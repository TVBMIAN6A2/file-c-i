import { useEffect, useRef, useState } from "react";
import { animate } from "framer-motion";

interface Props {
  value: number;
  decimals?: number;
  duration?: number;
  className?: string;
  suffix?: string;
  /** hiển thị dấu phẩy thập phân kiểu Việt Nam */
  vi?: boolean;
}

/** Số chạy dần lên – dùng cho XP, điểm */
export default function AnimatedNumber({ value, decimals = 0, duration = 0.8, className, suffix = "", vi = true }: Props) {
  const [shown, setShown] = useState(value);
  const prev = useRef(value);

  useEffect(() => {
    const controls = animate(prev.current, value, {
      duration,
      ease: "easeOut",
      onUpdate: (v) => setShown(v),
    });
    prev.current = value;
    return () => controls.stop();
  }, [value, duration]);

  let text = shown.toFixed(decimals);
  if (vi) text = text.replace(".", ",");
  return (
    <span className={className} style={{ fontVariantNumeric: "tabular-nums" }}>
      {text}
      {suffix}
    </span>
  );
}
