import type { AriaAttributes } from "react";

/** Extra attributes for the button that carries the control's semantics. */
export interface ControlAttributes extends AriaAttributes {
  /** Custom data attributes, such as data-testid, forwarded to the button. */
  [attribute: `data-${string}`]: string | number | boolean | null | undefined;
}
