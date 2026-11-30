import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { unwrapList } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import { listCmsMedia, uploadCmsMedia, type CmsMediaAsset } from "@/services/cms";
import { useUi } from "@/context/UiContext";

type Props = {
  open: boolean;
  onClose: () => void;
  onPick: (asset: CmsMediaAsset) => void;
};

export function MediaPickerModal({ open, onClose, onPick }: Props) {
  const { pushToast } = useUi();
  const [rows, setRows] = useState<CmsMediaAsset[]>([]);
  const [q, setQ] = useState("");

  async function load(query = q) {
    try {
      const res = await listCmsMedia(query ? { q: query } : undefined);
      setRows(unwrapList<CmsMediaAsset>(res.data));
    } catch (err) {
      pushToast({ title: "Media load failed", description: errorMessage(err), tone: "error" });
    }
  }

  useEffect(() => {
    if (open) void Promise.resolve().then(() => load());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <Modal open={open} title="Media library" onClose={onClose}>
      <div className="space-y-3">
        <div className="flex gap-2">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" />
          <Button variant="secondary" onClick={() => void load(q)}>
            Search
          </Button>
          <label className="inline-flex cursor-pointer items-center rounded-md border border-[var(--color-border)] px-3 text-sm">
            Upload
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                void uploadCmsMedia(file)
                  .then(() => load())
                  .catch((err) =>
                    pushToast({ title: "Upload failed", description: errorMessage(err), tone: "error" }),
                  );
              }}
            />
          </label>
        </div>
        <div className="grid max-h-80 grid-cols-3 gap-2 overflow-auto">
          {rows.map((asset) => (
            <button
              key={asset.id}
              type="button"
              className="overflow-hidden rounded-md border border-[var(--color-border)] text-left"
              onClick={() => {
                onPick(asset);
                onClose();
              }}
            >
              {asset.url ? (
                <img src={asset.url} alt={asset.alt_text ?? asset.filename} className="aspect-video w-full object-cover" />
              ) : (
                <div className="aspect-video bg-[var(--color-surface-muted)]" />
              )}
              <div className="truncate p-1 text-[11px]">{asset.filename}</div>
            </button>
          ))}
        </div>
      </div>
    </Modal>
  );
}
