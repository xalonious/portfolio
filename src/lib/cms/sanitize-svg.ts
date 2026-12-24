import createDOMPurify from "dompurify"
import { JSDOM } from "jsdom"

const svgNamespace = "http://www.w3.org/2000/svg"
const { window } = new JSDOM()
const purifier = createDOMPurify(window)
const parser = new window.DOMParser()
const serializer = new window.XMLSerializer()

const fragment = /^#[\w.:-]+$/
const localPaint = /^url\(\s*(["']?)#[\w.:-]+\1\s*\)$/i
const plainPaint = /^(?:#[\da-f]+|[a-z-]+|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([a-z\d\s+.,%/-]+\))$/i
const urlPresentationAttributes = new Set([
  "clip-path", "cursor", "fill", "filter", "marker", "marker-end",
  "marker-mid", "marker-start", "mask", "stroke",
])

purifier.addHook("uponSanitizeAttribute", (_node, attribute) => {
  const { attrName, attrValue } = attribute
  if (attrName === "href" || attrName === "xlink:href") {
    attribute.keepAttr = fragment.test(attrValue)
  } else if (urlPresentationAttributes.has(attrName)) {
    attribute.keepAttr = plainPaint.test(attrValue) || localPaint.test(attrValue)
  }
})

export function sanitizeSvg(input: Buffer): Buffer {
  const invalidSvg = "Upload a valid UTF-8 SVG image with an SVG root element."
  let source: string
  try {
    source = new TextDecoder("utf-8", { fatal: true }).decode(input)
  } catch {
    throw new Error(invalidSvg)
  }
  if (source.includes("<!DOCTYPE")) {
    throw new Error("SVG files must not contain a DOCTYPE declaration.")
  }

  try {
    const root = parser.parseFromString(source, "image/svg+xml").documentElement
    if (root.tagName !== "svg" || root.namespaceURI !== svgNamespace || !purifier.isSupported) {
      throw new Error("Invalid SVG root.")
    }

    const clean = purifier.sanitize(root, {
      IN_PLACE: true,
      USE_PROFILES: { svg: true, svgFilters: true },
      ALLOWED_NAMESPACES: [svgNamespace],
      FORBID_TAGS: ["style", "image", "feImage", "animateColor", "animateMotion", "animateTransform"],
      FORBID_ATTR: ["style", "xml:base"],
      KEEP_CONTENT: false,
    })
    return Buffer.from(serializer.serializeToString(clean))
  } catch {
    throw new Error(invalidSvg)
  }
}
