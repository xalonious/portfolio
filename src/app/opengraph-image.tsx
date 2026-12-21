import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { ImageResponse } from "next/og"

import { getCodingYears } from "@/lib/coding-years"

export const runtime = "nodejs"
export const revalidate = 86400
export const alt = "Xander — Full-Stack Developer & Designer"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

const colors = {
  background: "#1A1618",
  foreground: "#F2ECF0",
  secondary: "#D2C0C8",
  rose: "#D89BAA",
  rule: "#544149",
}

const mediumFont = readFile(join(process.cwd(), "src/app/_og/dm-sans-medium.ttf"))
const boldFont = readFile(join(process.cwd(), "src/app/_og/dm-sans-bold.ttf"))

export default async function OGImage() {
  const [medium, bold] = await Promise.all([mediumFont, boldFont])
  const codingYears = getCodingYears()

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: "58px 76px",
          backgroundColor: colors.background,
          color: colors.foreground,
          fontFamily: "DM Sans",
          fontWeight: 500,
        }}
      >
        <div
          style={{
            display: "flex",
            flex: 1,
            flexDirection: "column",
            justifyContent: "center",
            gap: 20,
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: 182,
              fontWeight: 700,
              lineHeight: 0.9,
              letterSpacing: "-0.065em",
              marginLeft: -8,
            }}
          >
            Xander
          </div>
          <div style={{ display: "flex", fontSize: 40, color: colors.secondary }}>
            Full-stack developer &amp; designer
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: `1px solid ${colors.rule}`,
            paddingTop: 24,
            fontSize: 26,
            lineHeight: 1,
          }}
        >
          <span>whoisxander.dev</span>
          <span style={{ color: colors.rose }}>{`${codingYears}+ years coding`}</span>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "DM Sans", data: medium, weight: 500, style: "normal" },
        { name: "DM Sans", data: bold, weight: 700, style: "normal" },
      ],
    },
  )
}
