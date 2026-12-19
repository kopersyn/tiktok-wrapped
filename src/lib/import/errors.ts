/** An import problem in words the person can act on. */
export class ImportError extends Error {
  constructor(readonly title: string, readonly fix: string) {
    super(title)
    this.name = 'ImportError'
  }
}

export const errors = {
  empty: (name: string) => new ImportError(`${name} is empty`, 'The download may have been interrupted. Download the file from TikTok again.'),
  tooLarge: (name: string) => new ImportError(`${name} is too large to open in a browser`, 'In TikTok, request the Activity category on its own instead of all data.'),
  badZip: (name: string) => new ImportError(`${name} can’t be opened as a ZIP`, 'It is damaged or only partly downloaded. Download it from TikTok again. The link works for 4 days.'),
  lockedZip: (name: string) => new ImportError(`${name} is password protected`, 'Unzip it yourself first, then drop the JSON file here.'),
  badJson: (name: string) => new ImportError(`${name} isn’t complete JSON`, 'It looks cut off or edited. Use the original file from TikTok’s ZIP.'),
  notTikTok: (name: string) => new ImportError(`${name} isn’t a TikTok data export`, 'Look for a ZIP called TikTok_Data, or user_data_tiktok.json inside it.'),
  noData: (name: string) => new ImportError(`There’s no TikTok activity in ${name}`, 'When you request your data, include the Activity category, or choose all data.'),
  translatedTxt: (name: string) => new ImportError(`${name} is a TXT export in a language this app can’t read`, 'Request your data again and pick JSON as the file format. JSON works in every language.'),
  type: (name: string) => new ImportError(`${name} isn’t a ZIP, JSON or TXT file`, 'Drop the ZIP you downloaded from TikTok. There’s no need to unpack it.'),
}
