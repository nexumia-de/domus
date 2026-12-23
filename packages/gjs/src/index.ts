// What the native apps share (docs/index.md). The files that import `gi://`
// run in GJS only; the tests import the pure ones by their file.
export {
  STORAGE_KINDS,
  createFromForm,
  storageOfForm,
  type CreateDeps,
  type CreateError,
  type CreateForm,
  type CreateFromFormResult,
  type StorageKind,
} from './create';
export { accentCss } from './accent';
export { installAppMenu, type AppMenuOptions, type MenuEntry } from './app-menu';
export { STYLES, choiceOf, type Style } from './choice';
export { choiceRow, styleRow, type ChoiceRowOptions } from './choice-row';
export { fieldMessage, type FieldMessage } from './field-message';
export { keepFocusOff } from './focus';
export { gioFiles } from './gio-files';
export { joinByLink, type JoinResult } from './join';
export { joinGroup, type JoinGroupOptions } from './join-group';
export { filePrefs, type FilePrefs } from './prefs';
export { randomBytes } from './random';
export { editOnTap } from './rows';
export { soupFetch } from './soup-fetch';
export { spacesGroup, type SpacesGroupOptions, type SpacesHost } from './spaces';
export { addStyle, applyStyle } from './style';
export { installWebPlatform, subtle } from './subtle';
export { TOAST_ROOM } from './toast-place';
export { createToasts, dialogToasts, type ToastUndo, type Toasts } from './toasts';
export { createKeyring, type Keyring, type KeyringOptions } from './keyring';
export {
  GITHUB_TOKEN,
  TEST_KEYRING,
  installReport,
  reportIssueUrl,
  showReportDialog,
  type ReportOptions,
} from './report-dialog';
