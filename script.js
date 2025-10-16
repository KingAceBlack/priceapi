const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const fileInfo = document.getElementById('fileInfo');
const fileName = document.getElementById('fileName');
const fileSize = document.getElementById('fileSize');
const tableContainer = document.getElementById('tableContainer');
const tableBody = document.getElementById('tableBody');

// API Configuration
const API_URL = 'http://localhost:3000/api'; // Change this to your deployed API URL

// Click to upload
uploadArea.addEventListener('click', () => {
    fileInput.click();
});

// File selected
fileInput.addEventListener('change', (e) => {
    handleFile(e.target.files[0]);
});

// Drag and drop
uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('dragover');
});

uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('dragover');
});

uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    
    const file = e.dataTransfer.files[0];
    if (file && file.name.endsWith('.csv')) {
        handleFile(file);
    } else {
        alert('Please upload a CSV file');
    }
});

function handleFile(file) {
    if (file) {
        fileName.textContent = `File: ${file.name}`;
        fileSize.textContent = `Size: ${(file.size / 1024).toFixed(2)} KB`;
        fileInfo.classList.add('show');
        
        // Read and convert CSV to JSON
        const reader = new FileReader();
        reader.onload = function(e) {
            const csvText = e.target.result;
            const jsonData = csvToJson(csvText);
            console.log('CSV converted to JSON:', jsonData);
            
            // Save to localStorage as backup
            localStorage.setItem('csvData', JSON.stringify(jsonData));
            localStorage.setItem('csvFileName', file.name);
            localStorage.setItem('csvUploadTime', new Date().toISOString());
            
            // Save to API
            saveDataToAPI(jsonData, file.name);
            
            // Display the table with the data
            displayTable(jsonData);
        };
        reader.readAsText(file);
    }
}

async function saveDataToAPI(data, fileName) {
    try {
        const response = await fetch(`${API_URL}/data`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                data: data,
                fileName: fileName
            })
        });

        const result = await response.json();
        
        if (result.success) {
            console.log('Data saved to API successfully:', result.metadata);
        } else {
            console.error('Error saving to API:', result.error);
            alert('Warning: Data saved locally but failed to save to server');
        }
    } catch (error) {
        console.error('Error connecting to API:', error);
        alert('Warning: Could not connect to server. Data saved locally only.');
    }
}

function csvToJson(csv) {
    const lines = csv.split('\n').filter(line => line.trim() !== '');
    const headers = lines[0].split(',').map(header => header.trim());
    const result = [];
    
    for (let i = 1; i < lines.length; i++) {
        const obj = {};
        const currentLine = lines[i].split(',');
        
        for (let j = 0; j < headers.length; j++) {
            obj[headers[j]] = currentLine[j] ? currentLine[j].trim() : '';
        }
        result.push(obj);
    }
    
    return result;
}

function displayTable(data) {
    // Clear existing table rows
    tableBody.innerHTML = '';
    
    // Populate table with data
    data.forEach(row => {
        const tr = document.createElement('tr');
        
        // Extract the specific fields we need
        const card = row.card || row.Card || '';
        const player = row.player || row.Player || '';
        const currentValue = row['current value'] || row['Current Value'] || row.currentValue || '';
        const slabSerial = row['Slab Serial #'] || row['slab serial #'] || row['Slab Serial'] || row['slab serial'] || row.slabSerial || '';
        
        tr.innerHTML = `
            <td>${card}</td>
            <td>${player}</td>
            <td>${currentValue}</td>
            <td>${slabSerial}</td>
        `;
        
        tableBody.appendChild(tr);
    });
    
    // Show the table
    tableContainer.classList.add('show');
}

// Load existing data on page load (try API first, fallback to localStorage)
window.addEventListener('DOMContentLoaded', async () => {
    try {
        const response = await fetch(`${API_URL}/data`);
        const result = await response.json();
        
        if (result.success && result.data && result.data.length > 0) {
            displayTable(result.data);
            
            if (result.metadata && result.metadata.fileName) {
                fileName.textContent = `File: ${result.metadata.fileName}`;
                fileInfo.classList.add('show');
            }
            
            console.log('Data loaded from API');
            return;
        }
    } catch (error) {
        console.log('Could not load from API, trying localStorage...');
    }
    
    // Fallback to localStorage
    const savedData = localStorage.getItem('csvData');
    if (savedData) {
        const jsonData = JSON.parse(savedData);
        const savedFileName = localStorage.getItem('csvFileName');
        
        if (savedFileName) {
            fileName.textContent = `File: ${savedFileName}`;
            fileInfo.classList.add('show');
        }
        
        displayTable(jsonData);
        console.log('Data loaded from localStorage');
    }
});