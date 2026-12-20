"use client"

import { useState } from "react"
import Image from "next/image"
import { FaCode } from "react-icons/fa"

export function TechnologyIcon({ icon, size }: { icon?: string | null; size: number }) {
  const [failedIcon, setFailedIcon] = useState<string>()
  if (!icon || icon === failedIcon) {
    return <FaCode aria-hidden="true" size={size} className="shrink-0 text-muted-foreground" />
  }
  return (
    <Image unoptimized src={icon} width={size} height={size} alt=""
      onError={() => setFailedIcon(icon)}
      className={`shrink-0 object-contain opacity-85 ${icon === "/tech/nextjs.svg" ? "light:brightness-0" : ""}`}
      style={{ width: size, height: size }} />
  )
}
