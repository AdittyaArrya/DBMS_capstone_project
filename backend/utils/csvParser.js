/**
 * Lightweight RFC-4180 compatible CSV parser (handles quoted fields & commas inside quotes)
 */
const parseCSVLine = (line) => {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
};

const normalizeKey = (header) => {
  const cleaned = header.toLowerCase().replace(/[^a-z0-9]/g, '');
  const map = {
    title: 'title',
    booktitle: 'title',
    name: 'title',
    author: 'author',
    authorname: 'author',
    isbn: 'isbn',
    isbn13: 'isbn',
    isbn10: 'isbn',
    category: 'category',
    genre: 'category',
    subject: 'category',
    publisher: 'publisher',
    publishedyear: 'publishedYear',
    year: 'publishedYear',
    totalcopies: 'totalCopies',
    copies: 'totalCopies',
    quantity: 'totalCopies',
    availablecopies: 'availableCopies',
    shelflocation: 'shelfLocation',
    shelf: 'shelfLocation',
    rack: 'shelfLocation',
    description: 'description',
  };
  return map[cleaned] || cleaned;
};

const parseBooksCSV = (csvText) => {
  const cleanText = csvText.replace(/^\uFEFF/, '');
  const lines = cleanText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return [];
  }

  const headers = parseCSVLine(lines[0]).map(normalizeKey);
  const records = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i]);
    if (values.every((v) => !v)) continue;
    const obj = {};
    headers.forEach((key, idx) => {
      obj[key] = values[idx] !== undefined ? values[idx] : '';
    });
    records.push(obj);
  }

  return records;
};

module.exports = { parseBooksCSV };
