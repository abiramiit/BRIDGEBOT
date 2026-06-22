import { useEffect, useState } from "react";
import QRCode from "qrcode";

interface Props {
  value: string;
  size?: number;
}

export function QRCodeDisplay({ value, size = 220 }: Props) {
  const [svg, setSvg] = useState<string>("");

  useEffect(() => {
    let mounted = true;
    QRCode.toString(value, {
      type: "svg",
      margin: 1,
      width: size,
      color: { dark: "#0D1B2A", light: "#FFFFFF" },
    })
      .then((s) => {
        if (mounted) setSvg(s);
      })
      .catch(() => {
        if (mounted) setSvg("");
      });
    return () => {
      mounted = false;
    };
  }, [value, size]);

  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className="rounded-lg bg-white p-3 shadow-md"
        style={{ width: size + 24, height: size + 24 }}
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      <p className="text-xs text-foreground/60">Scan to join</p>
    </div>
  );
}
