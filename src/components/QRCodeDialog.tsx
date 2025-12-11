import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Download } from "lucide-react";
import QRCode from "react-qr-code";
import { toast } from "sonner";

interface QRCodeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  url: string;
  shortCode: string;
}

export function QRCodeDialog({ open, onOpenChange, url, shortCode }: QRCodeDialogProps) {
  const downloadQRCode = () => {
    const svgElement = document.getElementById(`qrcode-svg-${shortCode}`);
    if (svgElement) {
      const svgData = new XMLSerializer().serializeToString(svgElement);
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      if (ctx) {
        const img = new Image();
        img.onload = () => {
          canvas.width = img.width;
          canvas.height = img.height;
          ctx.drawImage(img, 0, 0);
          const pngFile = canvas.toDataURL("image/png");
          const downloadLink = document.createElement("a");
          downloadLink.href = pngFile;
          downloadLink.download = `${shortCode}-qrcode.png`;
          document.body.appendChild(downloadLink);
          downloadLink.click();
          document.body.removeChild(downloadLink);
          toast.success("二维码已下载！");
        };
        img.src = "data:image/svg+xml;base64," + btoa(svgData);
      }
    } else {
      toast.error("无法找到二维码进行下载。");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[325px]">
        <DialogHeader>
          <DialogTitle>链接二维码</DialogTitle>
          <DialogDescription>
            扫描下方二维码即可访问该短链接
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center justify-center py-4 gap-4">
          <div className="rounded-lg border p-2 bg-white">
            <QRCode
              id={`qrcode-svg-${shortCode}`}
              value={url}
              size={200}
              level="H"
              bgColor="#ffffff"
              fgColor="#000000"
            />
          </div>
          <p className="text-sm text-muted-foreground break-all text-center">
            {url}
          </p>
        </div>
        <DialogFooter>
          <Button onClick={downloadQRCode} className="w-full">
            <Download className="mr-2 h-4 w-4" /> 下载二维码
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
