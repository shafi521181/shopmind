<?php

namespace App\Support\Catalog;

use DOMDocument;
use DOMElement;
use RuntimeException;
use ZipArchive;

/**
 * CSV and XLSX reader/writer for catalog transfer.
 * Spreadsheet formulas are rejected. They are never evaluated.
 */
final class CatalogSpreadsheet
{
    /** @var list<string> */
    public const HEADERS = [
        'product_group',
        'product_name',
        'product_slug',
        'brand',
        'category',
        'summary',
        'description',
        'status',
        'variant_sku',
        'variant_name',
        'variant_attributes',
        'price',
        'compare_at_price',
        'weight_grams',
        'media_ids',
        'seo_title',
        'seo_description',
    ];

    /**
     * @return array{headers: list<string>, rows: list<array{line: int, cells: array<string, string>, formulas: list<string>, numeric: list<string>}>}
     */
    public static function read(string $path, string $extension): array
    {
        return match (strtolower($extension)) {
            'csv', 'txt' => self::readCsv($path),
            'xlsx' => self::readXlsx($path),
            default => throw new RuntimeException('Unsupported spreadsheet type.'),
        };
    }

    /**
     * @param  list<array<string, string>>  $rows
     */
    public static function writeCsv(array $rows, bool $bom = true): string
    {
        $handle = fopen('php://temp', 'r+');
        if ($handle === false) {
            throw new RuntimeException('Could not build the CSV.');
        }
        if ($bom) {
            fwrite($handle, "\xEF\xBB\xBF");
        }
        fputcsv($handle, self::HEADERS);
        foreach ($rows as $row) {
            fputcsv($handle, array_map(
                fn (string $header) => self::neutralize($row[$header] ?? ''),
                self::HEADERS,
            ));
        }
        rewind($handle);
        $csv = stream_get_contents($handle);
        fclose($handle);

        return $csv === false ? '' : $csv;
    }

    /**
     * @param  list<array<string, string>>  $rows
     */
    public static function writeXlsx(array $rows): string
    {
        $sheet = self::sheetXml($rows);
        $tmp = tempnam(sys_get_temp_dir(), 'catx');
        if ($tmp === false) {
            throw new RuntimeException('Could not build the workbook.');
        }
        $zip = new ZipArchive;
        if ($zip->open($tmp, ZipArchive::OVERWRITE) !== true) {
            throw new RuntimeException('Could not build the workbook.');
        }
        $zip->addFromString('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?>'
            .'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
            .'<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
            .'<Default Extension="xml" ContentType="application/xml"/>'
            .'<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
            .'<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
            .'</Types>');
        $zip->addFromString('_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?>'
            .'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            .'<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
            .'</Relationships>');
        $zip->addFromString('xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8"?>'
            .'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
            .'<sheets><sheet name="Products" sheetId="1" r:id="rId1"/></sheets></workbook>');
        $zip->addFromString('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8"?>'
            .'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            .'<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
            .'</Relationships>');
        $zip->addFromString('xl/worksheets/sheet1.xml', $sheet);
        $zip->close();
        $bytes = file_get_contents($tmp);
        @unlink($tmp);

        return $bytes === false ? '' : $bytes;
    }

    public static function isFormula(string $value): bool
    {
        $trimmed = ltrim($value);

        return $trimmed !== '' && in_array($trimmed[0], ['=', '+', '-', '@'], true) && ! self::isPlainDecimal($trimmed);
    }

    /**
     * @param  list<array<string, string>>  $rows
     */
    private static function sheetXml(array $rows): string
    {
        $lines = ['<?xml version="1.0" encoding="UTF-8"?>',
            '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'];
        $all = array_merge([array_combine(self::HEADERS, self::HEADERS)], $rows);
        foreach ($all as $index => $row) {
            $cells = '';
            foreach (array_values(self::HEADERS) as $column => $header) {
                $value = self::neutralize((string) ($row[$header] ?? ''));
                $ref = self::columnName($column).($index + 1);
                $cells .= '<c r="'.$ref.'" t="inlineStr"><is><t>'.self::xml($value).'</t></is></c>';
            }
            $lines[] = '<row r="'.($index + 1).'">'.$cells.'</row>';
        }
        $lines[] = '</sheetData></worksheet>';

        return implode('', $lines);
    }

    /**
     * @return array{headers: list<string>, rows: list<array{line: int, cells: array<string, string>, formulas: list<string>, numeric: list<string>}>}
     */
    private static function readCsv(string $path): array
    {
        $handle = fopen($path, 'rb');
        if ($handle === false) {
            throw new RuntimeException('Could not read the CSV file.');
        }
        $first = fread($handle, 3);
        if ($first !== "\xEF\xBB\xBF") {
            rewind($handle);
        }
        $headers = fgetcsv($handle);
        if (! is_array($headers)) {
            fclose($handle);

            return ['headers' => [], 'rows' => []];
        }
        $headers = array_map(fn ($header) => self::cleanHeader((string) $header), $headers);
        $rows = [];
        $line = 1;
        while (($data = fgetcsv($handle)) !== false) {
            $line++;
            if ($data === [null] || (count($data) === 1 && trim((string) $data[0]) === '')) {
                continue;
            }
            $cells = [];
            $formulas = [];
            foreach ($headers as $index => $header) {
                if ($header === '') {
                    continue;
                }
                $value = isset($data[$index]) ? (string) $data[$index] : '';
                $cells[$header] = $value;
                if (self::isFormula($value)) {
                    $formulas[] = $header;
                }
            }
            $rows[] = ['line' => $line, 'cells' => $cells, 'formulas' => $formulas, 'numeric' => []];
        }
        fclose($handle);

        return ['headers' => array_values(array_filter($headers)), 'rows' => $rows];
    }

    /**
     * @return array{headers: list<string>, rows: list<array{line: int, cells: array<string, string>, formulas: list<string>, numeric: list<string>}>}
     */
    private static function readXlsx(string $path): array
    {
        $zip = new ZipArchive;
        if ($zip->open($path) !== true) {
            throw new RuntimeException('Could not read the workbook.');
        }
        $shared = self::sharedStrings($zip->getFromName('xl/sharedStrings.xml') ?: '');
        $sheet = $zip->getFromName('xl/worksheets/sheet1.xml');
        $zip->close();
        if ($sheet === false) {
            throw new RuntimeException('The workbook has no worksheet.');
        }

        $dom = new DOMDocument;
        $dom->loadXML($sheet);
        $grid = [];
        foreach ($dom->getElementsByTagName('*') as $node) {
            if (! $node instanceof DOMElement || $node->localName !== 'c') {
                continue;
            }
            $ref = $node->getAttribute('r');
            if (! preg_match('/^([A-Z]+)(\d+)$/', $ref, $match)) {
                continue;
            }
            $formula = false;
            $text = '';
            foreach ($node->childNodes as $child) {
                if (! $child instanceof DOMElement) {
                    continue;
                }
                if ($child->localName === 'f') {
                    $formula = true;
                }
                if ($child->localName === 'v') {
                    $text = $child->textContent;
                }
                if ($child->localName === 'is') {
                    $text = $child->textContent;
                }
            }
            if ($node->getAttribute('t') === 's' && $text !== '' && ctype_digit($text)) {
                $text = $shared[(int) $text] ?? '';
            }
            $grid[(int) $match[2]][$match[1]] = ['value' => $text, 'formula' => $formula, 'numeric' => $node->getAttribute('t') === '' && $text !== '' && is_numeric($text)];
        }
        if ($grid === []) {
            return ['headers' => [], 'rows' => []];
        }
        ksort($grid);
        $headerRow = $grid[1] ?? [];
        $headers = [];
        $columns = [];
        foreach ($headerRow as $column => $cell) {
            $name = self::cleanHeader($cell['value']);
            if ($name === '') {
                continue;
            }
            $headers[] = $name;
            $columns[$column] = $name;
        }
        $rows = [];
        foreach ($grid as $line => $cells) {
            if ($line === 1) {
                continue;
            }
            $assoc = [];
            $formulas = [];
            $numeric = [];
            $blank = true;
            foreach ($columns as $column => $name) {
                $cell = $cells[$column] ?? ['value' => '', 'formula' => false, 'numeric' => false];
                $assoc[$name] = $cell['value'];
                if (trim($cell['value']) !== '') {
                    $blank = false;
                }
                if ($cell['formula'] || self::isFormula($cell['value'])) {
                    $formulas[] = $name;
                }
                if ($cell['numeric']) {
                    $numeric[] = $name;
                }
            }
            if ($blank) {
                continue;
            }
            $rows[] = ['line' => $line, 'cells' => $assoc, 'formulas' => $formulas, 'numeric' => $numeric];
        }

        return ['headers' => $headers, 'rows' => $rows];
    }

    /**
     * @return list<string>
     */
    private static function sharedStrings(string $xml): array
    {
        if ($xml === '') {
            return [];
        }
        $dom = new DOMDocument;
        $dom->loadXML($xml);
        $strings = [];
        foreach ($dom->getElementsByTagName('*') as $node) {
            if ($node instanceof DOMElement && $node->localName === 'si') {
                $strings[] = $node->textContent;
            }
        }

        return $strings;
    }

    private static function cleanHeader(string $header): string
    {
        $header = preg_replace('/^\xEF\xBB\xBF/', '', $header) ?? $header;

        return strtolower(trim($header));
    }

    private static function neutralize(string $value): string
    {
        return self::isFormula($value) ? "'".$value : $value;
    }

    private static function isPlainDecimal(string $value): bool
    {
        return (bool) preg_match('/^[+-]?\d+(?:\.\d+)?$/', $value);
    }

    private static function columnName(int $index): string
    {
        $name = '';
        $index++;
        while ($index > 0) {
            $index--;
            $name = chr(65 + ($index % 26)).$name;
            $index = intdiv($index, 26);
        }

        return $name;
    }

    private static function xml(string $value): string
    {
        return htmlspecialchars($value, ENT_XML1 | ENT_QUOTES, 'UTF-8');
    }
}
