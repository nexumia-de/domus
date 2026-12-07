// The frame the household apps share: header with the place and the actions, the small sync
// icon with its error banner, the toast with Undo, the navigation, and the choices every
// settings page has. CSS: `@nexumia-de/hospes/frame.css` and `nav.css`, built on the tokens of
// each app (docs/frame.md).
export { createHeader, headerButton, headerLink } from './header';
export type { FrameHeader, HeaderAttrs, HeaderPage } from './header';
export { createSyncIndicator } from './sync-indicator';
export type { SyncIndicator, SyncIndicatorOptions } from './sync-indicator';
export { syncDisplay, worstStatus } from './sync-display';
export type { SyncDisplay } from './sync-display';
export { createToaster } from './toaster';
export type { Toaster, ToasterOptions, ToastAction } from './toaster';
export { drawIcon, el } from './dom';
export { FRAME_ICONS } from './icons';
export type { FrameIconName } from './icons';
export { openReportDialog } from './report-dialog';
export type { ReportDialog, ReportDialogOptions } from './report-dialog';
export { TOKEN_KEY, browserTokenStore } from './report-token';
export type { TokenStore } from './report-token';
export { segmented } from './choice';
export type { ChoiceOption, SegmentedOptions } from './choice';
export { displaySettings } from './display-settings';
export type { DisplaySettingsOptions } from './display-settings';
export { LANG_CHOICES, THEME_CHOICES, displayDe, displayEn } from './display-texts';
export type { DisplayTexts, LangChoice, ThemeChoice } from './display-texts';
export { createNav } from './nav';
export type { FrameNav, NavEntry } from './nav';
