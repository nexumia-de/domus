// Imports a file on the Data screen the way a person does: Import File, then
// the file in the chooser. A fresh profile opens its store after the screen
// is drawn, and a file set on the hidden input before that is dropped; a
// person cannot choose one then, as Import File stays disabled until the
// store is open, and the click waits for it to be enabled (issue 85).

/** Chooses `file` through Import File; the page shows #/settings/data. */
export const importFile = async (page, file) => {
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('button', { name: 'Import File', exact: true }).click(),
  ]);
  await chooser.setFiles(file);
};
