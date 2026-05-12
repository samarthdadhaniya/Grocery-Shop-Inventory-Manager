// Jalpeshkaka Shop Inventory - Google Apps Script Backend
// 1. Open your Google Sheet
// 2. Go to Extensions > Apps Script
// 3. Paste this entire code into the Code.gs file, replacing anything that's already there
// 4. Click the "Save" icon (or Ctrl+S)
// 5. Click "Deploy" > "New deployment"
// 6. Select type: "Web app"
// 7. Description: "v1", Execute as: "Me", Who has access: "Anyone"
// 8. Click Deploy and copy the "Web app URL"
// 9. Paste that URL into the React app's API configuration

const SCRIPT_PROP = PropertiesService.getScriptProperties();

// Handle GET requests (Fetching products)
function doGet(e) {
  try {
    const doc = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = doc.getSheets()[0]; // Use the first sheet
    
    // Get all data from the sheet
    const data = sheet.getDataRange().getValues();
    
    // If sheet is empty or only has headers
    if (data.length <= 1) {
      return ContentService
        .createTextOutput(JSON.stringify({ status: "success", data: [] }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    const headers = data[0];
    const rows = data.slice(1);
    
    // Convert array of arrays to array of objects
    const formattedData = rows.map((row, index) => {
      const obj = { id: index + 1 }; // Add simple ID based on row number
      headers.forEach((header, i) => {
        obj[header] = row[i];
      });
      return obj;
    });
    
    // Filter out completely empty rows
    const filteredData = formattedData.filter(row => row['ઉત્પાદન નામ (Product Name)'] || row['Product Name']);
    
    return ContentService
      .createTextOutput(JSON.stringify({ status: "success", data: filteredData }))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: "error", message: error.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// Handle POST requests (Adding a product)
function doPost(e) {
  try {
    // Enable CORS by returning proper headers (handled by ContentService JSON)
    const doc = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = doc.getSheets()[0];
    
    // Parse the incoming JSON payload
    let data;
    try {
      data = JSON.parse(e.postData.contents);
    } catch (parseError) {
      // Fallback if data comes as form parameters instead of JSON payload
      data = e.parameter;
    }
    
    // Setup Headers if sheet is empty
    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        "તારીખ (Date)", 
        "કેટેગરી (Category)", 
        "ઉત્પાદન નામ (Product Name)", 
        "ખરીદ કિંમત (Purchase Price)", 
        "વેચાણ કિંમત (Selling Price)"
      ]);
      // Format headers
      const headerRange = sheet.getRange(1, 1, 1, 5);
      headerRange.setFontWeight("bold");
      headerRange.setBackground("#f3f4f6");
    }
    
    // Check action type (add, edit, delete)
    const action = data.action || 'add';
    
    if (action === 'delete') {
      const sheetRow = data.id + 1; // ID 1 corresponds to row 2
      sheet.deleteRow(sheetRow);
      return ContentService
        .createTextOutput(JSON.stringify({ status: "success", message: "Product deleted!" }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    // Current date
    const date = new Date();
    const formattedDate = Utilities.formatDate(date, Session.getScriptTimeZone(), "dd/MM/yyyy HH:mm");
    
    if (action === 'edit') {
      const sheetRow = data.id + 1;
      const range = sheet.getRange(sheetRow, 1, 1, 5);
      range.setValues([[
        formattedDate,
        data.category || '',
        data.productName || '',
        data.purchasePrice || '',
        data.sellingPrice || ''
      ]]);
      return ContentService
        .createTextOutput(JSON.stringify({ status: "success", message: "Product updated!" }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    // Default: Add new row
    sheet.appendRow([
      formattedDate,
      data.category || '',
      data.productName || '',
      data.purchasePrice || '',
      data.sellingPrice || ''
    ]);
    
    return ContentService
      .createTextOutput(JSON.stringify({ status: "success", message: "Product added successfully!" }))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: "error", message: error.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// Support for OPTIONS request for CORS preflight
function doOptions(e) {
  return ContentService.createTextOutput("")
    .setMimeType(ContentService.MimeType.JSON);
}
