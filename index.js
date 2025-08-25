const express = require("express");
const app = express();

// Use IIS-assigned port or throw error if undefined
const port = process.env.PORT;
if (!port) {
    throw new Error("PORT not defined. This app must be run under IIS or with PORT manually set.");
}

// Allowed bank codes for IBAN validation
const VALID_BANK_CODES = ["INGB", "ABNA", "SNSB", "RABO", "AEGO", "ASNB", "BINB", "KNAB", "TRIO"];

// Middleware for Basic Authentication
function basicAuth(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Basic ")) {
        return res.status(401).json({ error: "Unauthorized: Missing credentials" });
    }

    const base64Credentials = authHeader.split(" ")[1];
    const credentials = Buffer.from(base64Credentials, "base64").toString("utf-8");
    const [username, password] = credentials.split(":");

    if (username !== "vois" || password !== "vznl1234") {
        return res.status(403).json({ error: "Forbidden: Invalid credentials" });
    }

    next();
}

// IBAN Generation Logic
function calculateIbanChecksum(iban) {
    let rearrangedIban = iban.slice(4) + iban.slice(0, 4);
    let convertedIban = rearrangedIban.split('').map(char => {
        return char.match(/[A-Z]/) ? BigInt(char.charCodeAt(0) - 55) : BigInt(char);
    }).join('');
    return (98n - (BigInt(convertedIban) % 97n)).toString().padStart(2, '0');
}

function generateIBAN(bankCode) {
    const countryCode = "NL";
    const accountNumber = Array.from({ length: 10 }, () => Math.floor(Math.random() * 10)).join('');
    const tempIban = `${countryCode}00${bankCode}${accountNumber}`;
    const checksum = calculateIbanChecksum(tempIban);
    return `${countryCode}${checksum}${bankCode}${accountNumber}`;
}

app.get("/generate-iban", basicAuth, (req, res) => {
    const { bankCode } = req.query;

    if (!bankCode) {
        return res.status(400).json({ error: "Bank code is required!" });
    }
    if (typeof bankCode !== "string" || !/^[A-Z]{4}$/.test(bankCode)) {
        return res.status(400).json({ error: "Invalid format! Bank code must be exactly 4 uppercase letters." });
    }
    if (!VALID_BANK_CODES.includes(bankCode)) {
        return res.status(400).json({ error: "Invalid bank code! Provide a valid bank code from the allowed list." });
    }

    const iban = generateIBAN(bankCode);
    res.json({ iban });
});

// Passport Generation Logic
function generatePassportNumber() {
    const letters = 'ABCDEFGHIJKLMNPQRSTUVWXYZ';
    const digits = '0123456789';
    let passportNumber = 'N';

    for (let i = 0; i < 6; i++) {
        const characterSet = Math.random() < 0.5 ? letters : digits;
        passportNumber += characterSet[Math.floor(Math.random() * characterSet.length)];
    }

    passportNumber += digits[Math.floor(Math.random() * digits.length)];
    passportNumber += calculateCheckDigit(passportNumber);

    return passportNumber;
}

function calculateCheckDigit(passportNumber) {
    let sum = 0;
    const weight = [7, 3, 1, 7, 3, 1, 7, 3, 1];

    for (let i = 0; i < passportNumber.length; i++) {
        let charValue = passportNumber[i];
        charValue = isNaN(charValue) ? charValue.charCodeAt(0) - 55 : parseInt(charValue, 10);
        sum += charValue * weight[i];
    }

    return sum % 10;
}

app.get("/generate-passport", basicAuth, (req, res) => {
    const passportNumber = generatePassportNumber();
    res.json({ passportNumber });
});

// EID Generation Logic
function generateEID() {
    let number = "";
    while (true) {
        number = "";
        for (let i = 0; i < 32; i++) {
            number += Math.floor(Math.random() * 10);
        }
        let numInt = BigInt(number);
        let remainder = numInt % 97n;

        if (remainder === 1n) {
            return number;
        }
    }
}

app.get("/generate-eid", basicAuth, (req, res) => {
    const eid = generateEID();
    res.json({ eid });
});

// IMEI Generation Logic
function generateIMEI() {
    const tac = "35693800";
    const serial = Math.floor(Math.random() * 1000000).toString().padStart(6, "0");
    const partialIMEI = tac + serial;

    function luhnChecksum(imei) {
        let sum = 0;
        for (let i = 0; i < imei.length; i++) {
            let digit = parseInt(imei.charAt(i), 10);
            if (i % 2 === 1) digit *= 2;
            if (digit > 9) digit -= 9;
            sum += digit;
        }
        return (sum % 10 === 0) ? 0 : (10 - (sum % 10));
    }

    const checksum = luhnChecksum(partialIMEI);
    return partialIMEI + checksum.toString();
}

app.get("/generate-imei", basicAuth, (req, res) => {
    const imei = generateIMEI();
    res.json({ imei });
});

// Start Server
app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});