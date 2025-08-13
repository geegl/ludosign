import type React from "react"
import Script from "next/script"

interface SEOHeadProps {
  jsonLd?: object
  children?: React.ReactNode
}

export function SEOHead({ jsonLd, children }: SEOHeadProps) {
  return (
    <>
      {jsonLd && (
        <Script id="json-ld" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      )}
      {children}
    </>
  )
}
