import { google } from 'googleapis';

const SCOPES = ['https://www.googleapis.com/auth/spreadsheets'];

function getAuth() {
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n');

  if (!email || !privateKey) {
    throw new Error('Google Credentials missing');
  }

  return new google.auth.JWT({
    email,
    key: privateKey,
    scopes: SCOPES,
  });
}

const sheets = google.sheets({ version: 'v4', auth: getAuth() });
const SPREADSHEET_ID = process.env.GOOGLE_SHEET_ID;

// Helper to get the correct Sheet Name (e.g. "Hoja 1", "Sheet1")
async function getSheetName(): Promise<string> {
  if (!SPREADSHEET_ID) throw new Error('Spreadsheet ID missing');

  const meta = await sheets.spreadsheets.get({
    spreadsheetId: SPREADSHEET_ID,
    fields: 'sheets.properties.title',
  });

  // Default to first sheet if available
  const title = meta.data.sheets?.[0]?.properties?.title;
  return title || 'Sheet1';
}

export interface WorkLog {
  // Let's store the actual row number (1-based) to be safe for A1 notation
  rowNumber: number;
  date: string;
  hours: number;
  minutes: number;
  activity: string;
  project: string;
}

export async function appendLog(data: Omit<WorkLog, 'rowId' | 'rowNumber'>) {
  if (!SPREADSHEET_ID) throw new Error('Spreadsheet ID missing');
  const sheetName = await getSheetName();

  // Columns: A:Fecha, B:Horas, C:Minutos, D:Actividad, E:Proyecto
  const values = [
    [data.date, data.hours, data.minutes, data.activity, data.project]
  ];

  const response = await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: `${sheetName}!A:E`, // Adjust Sheet name if necessary, assume Sheet1 or first sheet
    valueInputOption: 'USER_ENTERED',
    requestBody: {
      values,
    },
  });

  return response.data;
}

export async function getTodayLogs(): Promise<WorkLog[]> {
  // Optimized to use getAllLogs or implementing filter here?
  // Let's re-use the robust getAllLogs logic which now will use dynamic sheet name.
  const allParams = await getAllLogs();
  const today = new Date().toLocaleDateString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  return allParams.filter(log => log.date === today);
}

export async function getAllLogs(): Promise<WorkLog[]> {
  if (!SPREADSHEET_ID) throw new Error('Spreadsheet ID missing');
  const sheetName = await getSheetName();

  const response = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${sheetName}!A2:E`,
  });

  const rows = response.data.values || [];

  return rows.map((row, index) => ({
    rowNumber: index + 2,
    date: row[0], // Keep as string
    hours: Number(row[1] || 0),
    minutes: Number(row[2] || 0),
    activity: row[3] || '',
    project: row[4] || '',
  })).reverse(); // Newest first? Or Sheet order. Sheet order usually oldest first. 
  // Usually people want to see today (bottom) at top of UI. 
  // We'll reverse in UI or here.
}


export async function updateLog(rowNumber: number, data: Partial<WorkLog>) {
  if (!SPREADSHEET_ID) throw new Error('Spreadsheet ID missing');
  const sheetName = await getSheetName();

  // We can't easily update partial columns without reading first or constructing careful ranges.
  // Simplest is to write the WHOLE row again. But we need all data.
  // Or we can update specific cells if we know them.
  // Since our interface is simple, we might receive the full object or just changed fields.
  // Let's assume we receive the full updated fields for the row columns A-E.

  // Construct the range for that row.
  const range = `${sheetName}!A${rowNumber}:E${rowNumber}`;

  // We assume data contains at least the fields we want to write.
  // But if 'data' is partial, we might overwrite with undefined.
  // Best practice: Read, Merge, Write. OR expect full object.
  // Let's expect full object for simplicity in this helper, or handling it in Server Action.

  // IF we proceed with just overwriting what is passed, we might break it.
  // Let's assume the caller passes the FULL updated record content for simplicity.
  const values = [
    [data.date, data.hours, data.minutes, data.activity, data.project]
  ];

  await sheets.spreadsheets.values.update({
    spreadsheetId: SPREADSHEET_ID,
    range,
    valueInputOption: 'USER_ENTERED',
    requestBody: { values },
  });
}

export async function deleteLog(rowNumber: number) {
  if (!SPREADSHEET_ID) throw new Error('Spreadsheet ID missing');
  // For batchUpdate we actually need the SHEETS ID (number), not name.

  const meta = await sheets.spreadsheets.get({
    spreadsheetId: SPREADSHEET_ID,
    fields: 'sheets.properties',
  });

  // Assuming first sheet again. Ideally we match name if we used name elsewhere.
  const sheetId = meta.data.sheets?.[0]?.properties?.sheetId || 0;

  const request = {
    deleteDimension: {
      range: {
        sheetId: sheetId,
        dimension: "ROWS",
        startIndex: rowNumber - 1, // 0-indexed inclusive
        endIndex: rowNumber // 0-indexed exclusive
      }
    }
  };

  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: SPREADSHEET_ID,
    requestBody: {
      requests: [request],
    },
  });
}

export async function getProjects(): Promise<string[]> {
  if (!SPREADSHEET_ID) throw new Error('Spreadsheet ID missing');
  const sheetName = await getSheetName();

  const response = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: `${sheetName}!E2:E`,
  });

  const rows = response.data.values || [];
  // Get unique non-empty project names
  const projects = Array.from(new Set(
    rows
      .map(row => row[0])
      .filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
  ));

  return projects.sort();
}

