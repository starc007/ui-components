/** beUI Icons, linked from the navbar and announced once in a popup. */
export function iconsUrl(content: "navbar" | "mobile_nav" | "popup") {
  return `https://icons.beui.dev/?utm_source=beui&utm_medium=referral&utm_campaign=icons_launch&utm_content=${content}`;
}

/** When beUI Icons launched. The navbar's New badge and the launch popup last as long as a component's New badge. */
export const ICONS_LAUNCHED_AT = "2026-12-11";

/** localStorage: set once the visitor has closed or followed the launch popup. */
export const ICONS_LAUNCH_SEEN_KEY = "beui-icons-launch-seen";
