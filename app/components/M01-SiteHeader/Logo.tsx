// M01 Logo: the PDCA wordmark. The company name always sits beside it as text, so the image has an empty alt.
import { logo } from "~/content/images";

export function Logo({ className }: { className?: string }) {
  return (
    <img
      className={className}
      src={logo.src}
      srcSet={logo.srcSet}
      sizes="176px"
      alt=""
      width={logo.width}
      height={logo.height}
      decoding="async"
    />
  );
}
