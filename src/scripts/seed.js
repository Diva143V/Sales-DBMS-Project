import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ExcelJS from 'exceljs';
import { SalesDatabase } from '../db/index.js';
import { commitImport, EXPECTED_HEADERS } from '../importer/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '../..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const BACKUP_DIR = path.join(ROOT_DIR, 'backups');

/**
 * Generates a realistic 60-row synthetic workbook across all 5 tabs and imports it as a seed batch.
 */
export async function buildSeedWorkbookBuffer() {
  const wb = new ExcelJS.Workbook();

  const tabs = {
    Sales: [
      ['1', 'Amazon India Pvt. Ltd.', 'Kirti Sharma', '9845011223/9845011224', 'Events Lead', 'kirti.sharma@amazon.example.com', 'Brigade Gateway, Rajajinagar', 'Bangalore', 'Sarah', 'Monica', 'Interested in Q1 offsite', '2026-12-22', 'Caution: call only after 3 PM', 'Prefers Coorg property'],
      ['2', 'Amazon', 'Rohan Verma', '9845099887', 'HR Manager', 'rohan.v@amazon.example.com', 'World Trade Center', 'BANGALORE', 'Dolly', 'Monica', 'Not answered the call', '2026-12-20', 'Team outing for 80 pax', ''],
      ['3', 'Amazon', 'Meera Nair', '9845077665', 'Admin Head', 'meera.n@amazon.example.com', 'WTC Campus', 'Bangalore', 'Sarah', 'Monica', 'Sent brochure', '', 'Asked for corporate tariff', ''],
      ['4', 'Niraamaya Wellness', 'Poonam Rao', '9972283708/8045104548', 'Procurement', 'poonam@niraamaya.example.com', 'MG Road', 'Bangalore', 'Sarah', 'Kavita', 'Niraamya is a resort', '2026-12-24', 'Check partner tie-up', ''],
      ['5', 'Infosys Ltd', 'Arjun Menon', '9880112233', 'Facilities', 'arjun.m@infosys.example.com', 'Electronics City', 'BANGALORE', 'Dolly', 'Kaushik', 'Requested quote', '2026-12-28', 'Annual leadership retreat', ''],
      ['6', 'Wipro Enterprises', 'Sneha Kulkarni', '9740022110', 'Travel Desk', 'sneha.k@wipro.example.com', 'Sarjapur Road', 'Bangalore', 'Sarah', 'Monica', 'Not answered the call', '', 'Wrong number earlier, updated', ''],
      ['7', 'Flipkart Internet', 'Vikram Joshi', '9811122334', 'Ops Lead', 'vikram@flipkart.example.com', 'Outer Ring Road', 'Bangalore', 'Dolly', 'Kavita', 'Follow up next week', '2026-12-19', 'Needs 40 rooms', ''],
      ['8', 'Zomato Ltd', 'Ananya Gupta', '9810099881', 'Brand Manager', 'ananya@zomato.example.com', 'Golf Course Road', 'HARYANA', 'Sarah', 'Kaushik', 'Sent deck', '2026-12-21', 'Gurugram office team', ''],
      ['9', 'Swiggy', 'Karthik Iyer', '9900123456', 'People Ops', 'karthik@swiggy.example.com', 'Embassy Tech Village', 'Bangalore', 'Dolly', 'Monica', 'Busy, call later', '', '', ''],
      ['10', 'Razorpay Software', 'Divya Shetty', '9886655443', 'EA to CEO', 'divya@razorpay.example.com', 'Koramangala', 'bangalore', 'Sarah', 'Kavita', 'Confirmed interest', '2026-12-23', 'Board meeting 15 pax', ''],
      ['11', 'CRED', 'Nikhil Rao', '9845566778', 'Workplace Lead', 'nikhil@cred.example.com', 'Indiranagar', 'Bangalore', 'Dolly', 'Kaushik', 'Not answered the call', '', '', ''],
      ['12', 'Zerodha', 'Pooja Bhat', '9739988776', 'Admin', 'pooja@zerodha.example.com', 'JP Nagar', 'Bangalore', 'Sarah', 'Monica', 'Sent proposal', '2026-12-26', '', '']
    ],
    Sarah: [
      ['1', 'Tata Consultancy Services', 'Poonam Deshmukh', '9820011223', 'Travel Lead', 'poonam.d@tcs.example.com', 'Nariman Point', 'Mumbai', 'Sarah', 'Kavita', 'Requested revised quote', '2026-12-22', '50 rooms in Jan', ''],
      ['2', 'Reliance Industries', 'Amitabh Shah', '9820199887', 'VP Admin', 'amitabh@ril.example.com', 'BKC', 'Mumbai', 'Sarah', 'Monica', 'Caution: do not call before noon', '', 'VIP account', ''],
      ['3', 'HDFC Bank', 'Ritu Kapoor', '9820334455', 'HR Events', 'ritu.k@hdfc.example.com', 'Lower Parel', 'Mumbai', 'Sarah', 'Kaushik', 'Not answered the call', '2026-12-18', '', ''],
      ['4', 'Mahindra & Mahindra', 'Suresh Patil', '9822044556', 'Corporate Comm', 'suresh@mahindra.example.com', 'Worli', 'Mumbai', 'Sarah', 'Kavita', 'Site visit scheduled', '2026-12-27', 'Executive offsite', ''],
      ['5', 'L&T Infotech', 'Neha Joshi', '9823055667', 'Events', 'neha.j@lti.example.com', 'Powai', 'Mumbai', 'Sarah', 'Monica', 'Sent tariff', '', '', ''],
      ['6', 'Bajaj Finserv', 'Siddharth Kale', '9822112299', 'Admin', 'siddharth@bajaj.example.com', 'Viman Nagar', 'Pune', 'Sarah', 'Kaushik', 'Follow up in Jan', '2027-01-05', '', ''],
      ['7', 'Persistent Systems', 'Aditi Gokhale', '9823112288', 'HR', 'aditi@persistent.example.com', 'Senapati Bapat Rd', 'Pune', 'Sarah', 'Kavita', 'Not answered the call', '', '', ''],
      ['8', 'Kpit Technologies', 'Manish Tiwari', '9823445566', 'Facilities', 'manish@kpit.example.com', 'Hinjewadi', 'Pune', 'Sarah', 'Monica', 'Interested', '2026-12-23', '35 rooms', ''],
      ['9', 'Niraamya Retreats', 'Deepak Nair', '9847011223', 'Partner Desk', 'deepak@niraamya-retreats.example.com', 'Kovalam', 'Trivandrum', 'Sarah', 'Kavita', 'Cross-property inquiry', '', '', ''],
      ['10', 'Biocon Ltd', 'Shalini Menon', '9845123123', 'Procurement', 'shalini@biocon.example.com', 'Hebbagodi', 'Bangalore', 'Sarah', 'Kaushik', 'Sent brochure', '', '', ''],
      ['11', 'Cipla Ltd', 'Rajesh Khanna', '9820778899', 'Travel', 'rajesh@cipla.example.com', 'Peninsula Business Park', 'Mumbai', 'Sarah', 'Monica', 'Not answered the call', '', '', ''],
      ['12', 'Godrej Properties', 'Tanvi Mehta', '9820665544', 'Events', 'tanvi@godrej.example.com', 'Vikhroli', 'Mumbai', 'Sarah', 'Kavita', 'Asked for banquet capacity', '2026-12-29', '', '']
    ],
    Dolly: [
      ['1', 'Deloitte India', 'Pranav Malhotra', '9811223344/9811223345', 'Partner Ops', 'pranav@deloitte.example.com', 'DLF Cyber City', 'Gurugram', 'Dolly', 'Monica', 'Annual partner meet', '2026-12-21', '75 rooms needed', ''],
      ['2', 'EY India', 'Sakshi Arora', '9811334455', 'Events', 'sakshi@ey.example.com', 'Golf Course Ext', 'HARYANA', 'Dolly', 'Kavita', 'Sent proposal', '2026-12-24', '', ''],
      ['3', 'KPMG India', 'Varun Bansal', '9811445566', 'Admin', 'varun@kpmg.example.com', 'DLF Phase 2', 'Gurugram', 'Dolly', 'Kaushik', 'Not answered the call', '', '', ''],
      ['4', 'PwC India', 'Nandini Sen', '9830011223', 'HR', 'nandini@pwc.example.com', 'Salt Lake', 'Kolkata', 'Dolly', 'Monica', 'Confirmed dates', '2026-12-20', 'Booked 20 rooms', ''],
      ['5', 'Accenture India', 'Gaurav Sinha', '9845889900', 'Workplace', 'gaurav@accenture.example.com', 'Bellandur', 'BANGALORE', 'Dolly', 'Kavita', 'Follow up', '2026-12-25', '', ''],
      ['6', 'Capgemini', 'Pallavi Rao', '9845778899', 'Travel', 'pallavi@capgemini.example.com', 'Whitefield', 'Bangalore', 'Dolly', 'Kaushik', 'Wrong number on old sheet', '', 'Caution: verify number first', ''],
      ['7', 'Cognizant', 'Arvind Krishnan', '9840011223', 'Admin', 'arvind@cognizant.example.com', 'OMR', 'Chennai', 'Dolly', 'Monica', 'Sent tariff', '', '', ''],
      ['8', 'Zoho Corp', 'Lakshmi Sundaram', '9840122334', 'Events', 'lakshmi@zoho.example.com', 'Estancia IT Park', 'Chennai', 'Dolly', 'Kavita', 'Not answered the call', '', '', ''],
      ['9', 'Freshworks', 'Karthik Subramanian', '9840233445', 'People Ops', 'karthik.s@freshworks.example.com', 'Perungudi', 'Chennai', 'Dolly', 'Kaushik', 'Interested in Feb', '2027-01-10', '', ''],
      ['10', 'Dr Reddys Labs', 'Srinivas Rao', '9849011223', 'Corporate', 'srinivas@drreddys.example.com', 'Banjara Hills', 'Hyderabad', 'Dolly', 'Monica', 'Requested quote', '', '', ''],
      ['11', 'Microsoft India', 'Anjali Verma', '9849122334', 'Events', 'anjali@microsoft.example.com', 'Gachibowli', 'Hyderabad', 'Dolly', 'Kavita', 'Team offsite 60 pax', '2026-12-26', '', ''],
      ['12', 'Google India', 'Tarun Khanna', '9849233445', 'Admin', 'tarun@google.example.com', 'Kondapur', 'Hyderabad', 'Dolly', 'Kaushik', 'Do not call personal mobile', '', 'Caution: email only', '']
    ],
    Sheet1: [
      ['1', 'MakeMyTrip', 'Rishi Kapoor', '9810112233', 'B2B Partnerships', 'rishi@mmt.example.com', 'Udyog Vihar', 'Gurugram', 'Sarah', 'Monica', 'Contract renewal', '2026-12-30', '', ''],
      ['2', 'Yatra Online', 'Simran Kaur', '9810223344', 'Supplier Relations', 'simran@yatra.example.com', 'Sector 44', 'Gurugram', 'Dolly', 'Kavita', 'Not answered the call', '', '', ''],
      ['3', 'Cleartrip', 'Naveen Hegde', '9845334455', 'Contracting', 'naveen@cleartrip.example.com', 'Koramangala', 'Bangalore', 'Sarah', 'Kaushik', 'Sent rates', '', '', ''],
      ['4', 'EaseMyTrip', 'Mohit Jain', '9810334455', 'Holidays', 'mohit@easemytrip.example.com', 'Patparganj', 'New Delhi', 'Dolly', 'Monica', 'Follow up', '2026-12-22', '', ''],
      ['5', 'Thomas Cook', 'Farhan Ali', '9820445566', 'MICE', 'farhan@thomascook.example.com', 'Fort', 'Mumbai', 'Sarah', 'Kavita', 'Group inquiry 100 pax', '2026-12-24', '', ''],
      ['6', 'SOTC Travel', 'Meenal Desai', '9820556677', 'MICE', 'meenal@sotc.example.com', 'Andheri East', 'Mumbai', 'Dolly', 'Kaushik', 'Requested availability', '', '', ''],
      ['7', 'Cox & Kings', '', '080223344', 'Desk', '', 'MG Road', 'Bangalore', 'Sarah', 'Monica', 'Company-only inquiry', '', 'Landline without area code test', ''],
      ['8', 'Club Mahindra', 'Vivek Nair', '9840556677', 'Alliances', 'vivek@clubmahindra.example.com', 'T Nagar', 'Chennai', 'Dolly', 'Kavita', 'Not answered the call', '', '', ''],
      ['9', 'Sterling Holidays', 'Priya Menon', '9840667788', 'Corporate', 'priya@sterling.example.com', 'Nungambakkam', 'Chennai', 'Sarah', 'Kaushik', 'Sent deck', '', '', ''],
      ['10', 'Taj Hotels', 'Devika Singh', '9820889900', 'Events', 'devika@taj.example.com', 'Apollo Bunder', 'Mumbai', 'Dolly', 'Monica', 'Partner referral', '', '', ''],
      ['11', 'Oberoi Group', 'Kabir Bedi', '9810445566', 'Sales', 'kabir@oberoi.example.com', 'Zakir Hussain Marg', 'New Delhi', 'Sarah', 'Kavita', 'Not answered the call', '', '', ''],
      ['12', 'ITC Hotels', 'Nisha Sharma', '9810556677', 'MICE', 'nisha@itchotels.example.com', 'Vasant Vihar', 'New Delhi', 'Dolly', 'Kaushik', 'Follow up later', '2027-01-15', '', '']
    ],
    'AYS Inquiries': [
      ['1', 'AYS Weddings', 'Rhea Kapoor', '9820990011', 'Planner', 'rhea@ays.example.com', 'Bandra West', 'Mumbai', 'Sarah', 'Monica', 'Destination wedding 120 rooms', '2026-12-23', 'High priority', ''],
      ['2', 'WedMeGood', 'Aakash Mehta', '9810667788', 'Vendor Lead', 'aakash@wedmegood.example.com', 'Sector 29', 'Gurugram', 'Dolly', 'Kavita', 'Listing inquiry', '', '', ''],
      ['3', 'ShaadiSaga', 'Tanya Verma', '9810778899', 'Partnerships', 'tanya@shaadisaga.example.com', 'Hauz Khas', 'New Delhi', 'Sarah', 'Kaushik', 'Not answered the call', '', '', ''],
      ['4', 'Marigold Events', 'Karan Johar', '9820111222', 'Director', 'karan@marigoldevents.example.com', 'Juhu', 'Mumbai', 'Dolly', 'Monica', '3-day buyout inquiry', '2026-12-27', '', ''],
      ['5', 'Seven Steps Weddings', 'Sonia Gandhi', '9811556677', 'Producer', 'sonia@sevensteps.example.com', 'Connaught Place', 'New Delhi', 'Sarah', 'Kavita', 'Sent floor plans', '', '', ''],
      ['6', 'Motwane Entertainment', 'Rohan Motwane', '9820222333', 'Lead', 'rohan@motwane.example.com', 'Worli Sea Face', 'Mumbai', 'Dolly', 'Kaushik', 'Follow up', '2026-12-29', '', ''],
      ['7', 'Percept ICE', 'Shreya Rao', '9845445566', 'Client Servicing', 'shreya@percept.example.com', 'Indiranagar', 'Bangalore', 'Sarah', 'Monica', 'Corporate gala', '', '', ''],
      ['8', 'Wizcraft', 'Nitin Arora', '9820333444', 'Production', 'nitin@wizcraft.example.com', 'Andheri West', 'Mumbai', 'Dolly', 'Kavita', 'Not answered the call', '', '', ''],
      ['9', 'Fountainhead MKTG', 'Zoya Akhtar', '9820444555', 'Events', 'zoya@fountainhead.example.com', 'Lower Parel', 'Mumbai', 'Sarah', 'Kaushik', 'Asked for outdoor lawn', '2026-12-25', '', ''],
      ['10', 'DNA Networks', 'Kiran Kumar', '9845556677', 'Ops', 'kiran@dnanetworks.example.com', 'Sadashivanagar', 'Bangalore', 'Dolly', 'Monica', 'Sent brochure', '', '', ''],
      ['11', 'Encompass Events', 'Maya Lin', '9810889900', 'Lead', 'maya@encompass.example.com', 'Okhla', 'New Delhi', 'Sarah', 'Kavita', 'Caution: client postponed to Q2', '', '', ''],
      ['12', 'Tamarind Global', 'Raghavendra Rao', '9820555666', 'MICE & Weddings', 'raghav@tamarind.example.com', 'Prabhadevi', 'Mumbai', 'Dolly', 'Kaushik', 'Requested buyout rates', '2026-12-31', '', '']
    ]
  };

  for (const [tabName, rows] of Object.entries(tabs)) {
    const ws = wb.addWorksheet(tabName);
    ws.addRow(EXPECTED_HEADERS);
    for (const r of rows) {
      ws.addRow(r);
    }
  }

  return Buffer.from(await wb.xlsx.writeBuffer());
}

async function main() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(BACKUP_DIR, { recursive: true });

  const dbPath = process.env.DB_PATH || path.join(DATA_DIR, 'sales.db');
  const salesDb = new SalesDatabase(dbPath, { backupDir: BACKUP_DIR });

  try {
    const buffer = await buildSeedWorkbookBuffer();
    const result = await commitImport(salesDb, buffer, { fileName: 'seed_sales_database_2026.xlsx' });

    // Mark a couple of contacts as booked / in_progress / follow_up_later for realistic KPIs
    salesDb.updateBookingStatusByNames(['Nandini Sen', 'Rhea Kapoor', 'Kirti Sharma'], 'booked');
    salesDb.updateBookingStatusByNames(['Poonam Rao', 'Divya Shetty', 'Pranav Malhotra'], 'in_progress');
    salesDb.updateBookingStatusByNames(['Vikram Joshi', 'Ananya Gupta', 'Ritu Kapoor'], 'follow_up_later');

    console.log(`Seed complete: batch #${result.batchId}, ${result.insertedContacts} contacts imported across 5 tabs.`);
  } finally {
    salesDb.close();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
