
// "use client";
// import React, { useState, useEffect, useMemo, useCallback } from 'react';
// import dynamic from 'next/dynamic';
// import * as LucideIcons from 'lucide-react';
// import Papa from 'papaparse'; // Import papaparse for CSV parsing
// import {
//   Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, Pie, Cell, Bar,
//   LabelList
// } from 'recharts';

// // Dynamic imports for recharts components (for Next.js app directory SSR compatibility)
// const ResponsiveContainer = dynamic(() => import('recharts').then(m => m.ResponsiveContainer), { ssr: false });
// const LineChart = dynamic(() => import('recharts').then(m => m.LineChart), { ssr: false });
// const PieChart = dynamic(() => import('recharts').then(m => m.PieChart), { ssr: false });
// const BarChart = dynamic(() => import('recharts').then(m => m.BarChart), { ssr: false });

// // Define the structure of your raw CSV data rows
// interface CsvDataRow {
//   timestamp: string;
//   score: number; // Assuming 'score' is AQI
//   temp: number;
//   humid: number;
//   co2: number;
//   voc: number;
//   pm25: number;
//   pm10: number;
// }

// // Define the structure for weekly aggregated data
// interface WeeklyDataRow {
//   weekLabel: string; // e.g., "Jul Week 1"
//   avgScore: number;
//   avgTemp: number;
//   avgCo2: number;
//   avgVoc: number;
//   avgPm25: number;
//   avgPm10: number;
//   avgHumid: number;
// }

// // Define the structure for processed data per school/test space
// interface ProcessedSchoolData {
//   temporal: WeeklyDataRow[]; // Now holds aggregated weekly data
//   pollutants: { name: string; value: number; }[];
//   rawData: CsvDataRow[]; // Added to store raw data for peak hour analysis
// }

// // Helper function to get a simplified week number (1-52) from a Date object
// // This is not ISO week, but sufficient for relative weekly grouping within a year
// const getWeekNumber = (d: Date): number => {
//   const date = new Date(d.getTime());
//   date.setHours(0, 0, 0, 0);
//   // Sunday in current week decides the year.
//   date.setDate(date.getDate() + 3 - (date.getDay() + 6) % 7);
//   // January 4 is always in week 1.
//   const week1 = new Date(date.getFullYear(), 0, 4);
//   // Adjust to Sunday in week 1 and count number of weeks from date to week1.
//   return 1 + Math.round(((date.getTime() - week1.getTime()) / 86400000 - 3 + (week1.getDay() + 6) % 7) / 7);
// };

// // Helper function to aggregate daily CsvDataRow into WeeklyDataRow
// const aggregateDataWeekly = (data: CsvDataRow[]): WeeklyDataRow[] => {
//   const weeklyMap = new Map<string, {
//     sum: { [key: string]: number },
//     count: number,
//     firstDate: Date // To help with sorting by actual date
//   }>();

//   data.forEach(row => {
//     const date = new Date(row.timestamp);
//     if (isNaN(date.getTime())) { // Skip invalid dates
//       console.warn('Invalid timestamp encountered:', row.timestamp);
//       return;
//     }

//     const year = date.getFullYear();
//     const month = date.toLocaleString('default', { month: 'short' });
//     const week = getWeekNumber(date);
//     const weekLabel = `${month} Week ${week}`; // e.g., "Jul Week 1"

//     if (!weeklyMap.has(weekLabel)) {
//       weeklyMap.set(weekLabel, {
//         sum: {
//           score: 0, pm25: 0, pm10: 0, co2: 0, voc: 0, temp: 0, humid: 0,
//         },
//         count: 0,
//         firstDate: date
//       });
//     }
//     const entry = weeklyMap.get(weekLabel)!;

//     // Sum up all pollutant values, handling undefined/null gracefully
//     Object.keys(entry.sum).forEach(key => {
//       entry.sum[key] += (row as any)[key] || 0;
//     });
//     entry.count++;
//   });

//   const aggregated: WeeklyDataRow[] = [];
//   // Sort entries by their first date to ensure chronological order
//   const sortedEntries = Array.from(weeklyMap.entries()).sort(([, a], [, b]) =>
//     a.firstDate.getTime() - b.firstDate.getTime()
//   );

//   sortedEntries.forEach(([weekLabel, entry]) => {
//     aggregated.push({
//       weekLabel,
//       avgScore: entry.sum.score / entry.count,
//       avgPm25: entry.sum.pm25 / entry.count,
//       avgPm10: entry.sum.pm10 / entry.count,
//       avgCo2: entry.sum.co2 / entry.count,
//       avgVoc: entry.sum.voc / entry.count,
//       avgTemp: entry.sum.temp / entry.count,
//       avgHumid: entry.sum.humid / entry.count,
//     });
//   });

//   return aggregated;
// };


// // Initial data structure for all schools and test spaces
// // This will be populated by fetching and parsing CSVs in useEffect
// const initialDataStructure: Record<string, Record<string, ProcessedSchoolData>> = {
//   SCIT: {
//     'plants': { temporal: [], pollutants: [], rawData: [] },
//     'no-plants': { temporal: [], pollutants: [], rawData: [] },
//   },
//   SLASS: {
//     'plants': { temporal: [], pollutants: [], rawData: [] },
//     'no-plants': { temporal: [], pollutants: [], rawData: [] },
//   },
//   SVAD: {
//     'plants': { temporal: [], pollutants: [], rawData: [] },
//     'no-plants': { temporal: [], pollutants: [], rawData: [] },
//   },
//   Architecture: {
//     'plants': { temporal: [], pollutants: [], rawData: [] },
//     'no-plants': { temporal: [], pollutants: [] , rawData: []},
//   },
//   BBA: {
//     'plants': { temporal: [], pollutants: [], rawData: [] },
//     'no-plants': { temporal: [] , pollutants: [], rawData: [] },
//   },
//   'Sartaj Aziz': {
//     'plants': { temporal: [], pollutants: [], rawData: [] },
//     'no-plants': { temporal: [], pollutants: [] , rawData: []},
//   },
//   'Hostel Block': {
//     'plants': { temporal: [], pollutants: [], rawData: [] },
//     'no-plants': { temporal: [], pollutants: [] , rawData: []},
//   },
//   // Add other schools here if you have data for them
// };

// // Color palettes for charts
// const PIE_COLORS = ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40'];
// const LINE_COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#00c49f', '#d0ed57', '#a4de6c'];

// const schools = Object.keys(initialDataStructure);
// // List of pollutants available for selection in the dropdown, mapping keys to display labels
// const pollutants = [
//   { key: 'avgScore', label: 'AQI Score' },
//   { key: 'avgPm25', label: 'PM2.5' },
//   { key: 'avgPm10', label: 'PM10' },
//   { key: 'avgCo2', label: 'CO2' },
//   { key: 'avgVoc', label: 'VOC' },
//   { key: 'avgTemp', label: 'Temperature' },
//   { key: 'avgHumid', label: 'Humidity' },
// ];

// const months = [
//   { key: 'January', label: 'January' },
//   { key: 'February', label: 'February' },
//   { key: 'March', label: 'March' },
//   { key: 'April', label: 'April' },
//   { key: 'May', label: 'May' },
//   { key: 'June', label: 'June' },
//   { key: 'July', label: 'July' },
//   { key: 'August', label: 'August' },
//   { key: 'September', label: 'September' },
//   { key: 'October', label: 'October' },
//   { key: 'November', label: 'November' },
//   { key: 'December', label: 'December' },
// ];

// // Helper function to get the unit for a given pollutant key
// const getPollutantUnit = (pollutantKey: string): string => {
//   switch (pollutantKey) {
//     case 'avgScore': return ''; // AQI is a score, no specific unit
//     case 'avgPm25': return 'µg/m³';
//     case 'avgPm10': return 'µg/m³';
//     case 'avgCo2': return 'ppm';
//     case 'avgVoc': return 'ppb';
//     case 'avgTemp': return '°C';
//     case 'avgHumid': return '%';
//     default: return '';
//   }
// };

// // Helper function to map selectedPollutant keys to raw data keys
// const getRawDataKey = (selectedPollutantKey: string): keyof CsvDataRow => {
//   switch (selectedPollutantKey) {
//     case 'avgScore': return 'score';
//     case 'avgPm25': return 'pm25';
//     case 'avgPm10': return 'pm10';
//     case 'avgCo2': return 'co2';
//     case 'avgVoc': return 'voc';
//     case 'avgTemp': return 'temp';
//     case 'avgHumid': return 'humid';
//     default: return 'score'; // Fallback to score if key not found
//   }
// };


// export default function Home() {
//   // State variables for selected school, test space, pollutant, data, and dark mode
//   const [selectedSchool, setSelectedSchool] = useState(schools[0]);
//   const [selectedTestSpace, setSelectedTestSpace] = useState<'plants' | 'no-plants'>('plants');
//   const [selectedPollutant, setSelectedPollutant] = useState('avgScore'); // Default to AQI (score)
//   const [selectedMonth, setSelectedMonth] = useState('June'); // Default to June as per your request
//   const [data, setData] = useState<Record<string, Record<string, ProcessedSchoolData>>>(initialDataStructure);
//   const [allSchoolsTestSpaceComparisonData, setAllSchoolsTestSpaceComparisonData] = useState<any[]>([]); // Renamed for clarity
//   const [isDarkMode, setIsDarkMode] = useState(false);

//   // Function to fetch and parse CSV data for a given school, test space, and month
//   const fetchCsvData = useCallback(async (schoolName: string, testSpace: 'plants' | 'no-plants', month: string): Promise<CsvDataRow[]> => {
//     // Construct the file path based on school name, test space type, and month
//     // Example: /data/SCIT/testspace1June.csv
//     const fileName = `${testSpace === 'plants' ? 'testspace1' : 'testspace2'}${month}.csv`;
//     const filePath = `/data/${schoolName}/${fileName}`;
//     try {
//       const response = await fetch(filePath);
//       if (!response.ok) {
//         console.error(`Failed to fetch ${filePath}: ${response.statusText}. Please ensure CSV files are in public/data/${schoolName}/ and named correctly (e.g., testspace1June.csv).`);
//         return []; // Return empty array if fetch fails
//       }
//       const text = await response.text();
//       return new Promise((resolve, reject) => {
//         Papa.parse(text, {
//           header: true, // Treat the first row as headers
//           dynamicTyping: true, // Automatically convert strings to numbers, booleans, etc.
//           skipEmptyLines: true, // Ignore empty rows
//           complete: (results) => {
//             // Filter out rows that don't have a valid timestamp or score (AQI)
//             const parsedData: CsvDataRow[] = results.data.filter((row: any) => {
//               const isValidTimestamp = !isNaN(new Date(row.timestamp).getTime());
//               const isValidScore = typeof row.score === 'number' && !isNaN(row.score); // Assuming score is always present
//               return isValidTimestamp && isValidScore;
//             }).map((row: any) => ({
//               // Map parsed row data to the CsvDataRow interface, providing defaults for optional fields
//               timestamp: row.timestamp,
//               score: row.score || 0,
//               temp: row.temp || 0,
//               humid: row.humid || 0,
//               co2: row.co2 || 0,
//               voc: row.voc || 0,
//               pm25: row.pm25 || 0,
//               pm10: row.pm10 || 0,
//             }));
//             resolve(parsedData);
//           },
//           error: (error: any) => {
//             console.error(`Error parsing ${filePath}:`, error);
//             reject(error); // Reject the promise if parsing fails
//           }
//         });
//       });
//     } catch (error) {
//       console.error(`Error fetching or parsing ${filePath}:`, error);
//       return []; // Return empty array if an error occurs during fetch
//     }
//   }, []);

//   // Effect hook to load data for the currently selected school, test space, and month
//   useEffect(() => {
//     const loadCurrentSchoolData = async () => {
//       // Fetch raw data for the selected school, test space, and month
//       const rawData = await fetchCsvData(selectedSchool, selectedTestSpace, selectedMonth);

//       // Aggregate raw data into weekly averages
//       const aggregatedData = aggregateDataWeekly(rawData);

//       // Update the data state for the current selection
//       setData(prevData => ({
//         ...prevData,
//         [selectedSchool]: {
//           ...prevData[selectedSchool],
//           [selectedTestSpace]: {
//             temporal: aggregatedData,
//             // Recalculate pollutants for pie chart based on raw data for current selection
//             pollutants: rawData.length > 0 ? [
//               { name: 'PM2.5', value: rawData.reduce((sum, row) => sum + (row.pm25 || 0), 0) / rawData.length },
//               { name: 'PM10', value: rawData.reduce((sum, row) => sum + (row.pm10 || 0), 0) / rawData.length },
//               { name: 'CO2', value: rawData.reduce((sum, row) => sum + (row.co2 || 0), 0) / rawData.length },
//               { name: 'VOC', value: rawData.reduce((sum, row) => sum + (row.voc || 0), 0) / rawData.length },
//             ].filter(p => p.value > 0) : [],
//             rawData: rawData, // Store rawData for peak hour analysis
//           },
//         },
//       }));
//     };

//     loadCurrentSchoolData();
//   }, [selectedSchool, selectedTestSpace, selectedMonth, fetchCsvData]); // Re-run when selections change

//   // // Effect hook to load comparison data for 'plants' vs 'no-plants' for the selected pollutant across all schools
//   // useEffect(() => {
//   //   const loadAllSchoolsComparisonData = async () => {
//   //     const pollutantKeyForRawData = getRawDataKey(selectedPollutant);
//   //     const comparisonData: any[] = [];

//   //     for (const school of schools) {
//   //       const plantsDataRaw = await fetchCsvData(school, 'plants', selectedMonth);
//   //       const avgPlants = plantsDataRaw.reduce((sum, row) => sum + (row as any)[pollutantKeyForRawData] || 0, 0) / (plantsDataRaw.length || 1);

//   //       const noPlantsDataRaw = await fetchCsvData(school, 'no-plants', selectedMonth);
//   //       const avgNoPlants = noPlantsDataRaw.reduce((sum, row) => sum + (row as any)[pollutantKeyForRawData] || 0, 0) / (noPlantsDataRaw.length || 1);

//   //       comparisonData.push({
//   //         school: school,
//   //         plants: parseFloat(avgPlants.toFixed(2)),
//   //         noPlants: parseFloat(avgNoPlants.toFixed(2))
//   //       });
//   //     }
//   //     setAllSchoolsTestSpaceComparisonData(comparisonData);
//   //   };
//   //   loadAllSchoolsComparisonData();
//   // }, [selectedPollutant, selectedMonth, fetchCsvData]); // Re-run when pollutant or month changes
//   // Effect hook to load comparison data for 'plants' vs 'no-plants' for the selected pollutant across all schools
//   useEffect(() => {
//     const loadAllSchoolsComparisonData = async () => {
//       const pollutantKeyForRawData = getRawDataKey(selectedPollutant);
//       const comparisonData: any[] = [];

//       // Loop through all schools defined in the 'schools' array (derived from initialDataStructure)
//       for (const school of schools) {
//         // Fetch data for 'plants' test space for the current school and selected month
//         const plantsDataRaw = await fetchCsvData(school, 'plants', selectedMonth);
//         // Calculate average pollutant value for 'plants' test space
//         const avgPlants = plantsDataRaw.reduce((sum, row) => sum + (row as any)[pollutantKeyForRawData] || 0, 0) / (plantsDataRaw.length || 1);

//         // Fetch data for 'no-plants' test space for the current school and selected month
//         const noPlantsDataRaw = await fetchCsvData(school, 'no-plants', selectedMonth);
//         // Calculate average pollutant value for 'no-plants' test space
//         const avgNoPlants = noPlantsDataRaw.reduce((sum, row) => sum + (row as any)[pollutantKeyForRawData] || 0, 0) / (noPlantsDataRaw.length || 1);

//         // Add the aggregated data for the current school to the comparisonData array
//         comparisonData.push({
//           school: school, // The name of the school
//           plants: parseFloat(avgPlants.toFixed(2)), // Average pollutant value for 'plants'
//           noPlants: parseFloat(avgNoPlants.toFixed(2)) // Average pollutant value for 'no-plants'
//         });
//       }
//       // Update the state with the new comparison data for all schools
//       setAllSchoolsTestSpaceComparisonData(comparisonData);
//     };
//     // Call the data loading function
//     loadAllSchoolsComparisonData();
//   }, [selectedPollutant, selectedMonth, fetchCsvData]); 

//   // Memoized data for the currently selected school and test space
//   const currentSchoolTemporalData = useMemo(() => {
//     return data[selectedSchool]?.[selectedTestSpace]?.temporal || [];
//   }, [data, selectedSchool, selectedTestSpace]);

//   // Memoized pollutant distribution data for the currently selected school and test space
//   const currentSchoolPollutantsData = useMemo(() => {
//     return data[selectedSchool]?.[selectedTestSpace]?.pollutants || [];
//   }, [data, selectedSchool, selectedTestSpace]);

//   // Memoized raw data for the currently selected school and test space (for peak hour analysis)
//   const currentRawData = useMemo(() => {
//     return data[selectedSchool]?.[selectedTestSpace]?.rawData || [];
//   }, [data, selectedSchool, selectedTestSpace]);

//   // Find the selected pollutant's label for display
//   const selectedPollutantLabel = useMemo(() => {
//     return pollutants.find(p => p.key === selectedPollutant)?.label || selectedPollutant;
//   }, [selectedPollutant]);

//   // Calculate Average, Min, Max for the selected pollutant in the current temporal data
//   const { avgValue, minValue, maxValue } = useMemo(() => {
//     const values = currentSchoolTemporalData.map(row => (row as any)[selectedPollutant])
//                                             .filter(value => typeof value === 'number' && !isNaN(value));

//     if (values.length === 0) {
//       return { avgValue: 0, minValue: 0, maxValue: 0 };
//     }

//     const sum = values.reduce((acc, val) => acc + val, 0);
//     const avg = sum / values.length;
//     const min = Math.min(...values);
//     const max = Math.max(...values);

//     return { avgValue: parseFloat(avg.toFixed(2)), minValue: parseFloat(min.toFixed(2)), maxValue: parseFloat(max.toFixed(2)) };
//   }, [currentSchoolTemporalData, selectedPollutant]);

//   // Calculate Analyzed Average Peak Hours for the selected pollutant
//   const analyzedPeakHours = useMemo(() => {
//     if (currentRawData.length === 0) return 'N/A';

//     const hourlySums: { [hour: string]: { sum: number; count: number } } = {};
//     const pollutantKeyForRawData = getRawDataKey(selectedPollutant); // Use helper function

//     currentRawData.forEach(row => {
//       const date = new Date(row.timestamp);
//       if (isNaN(date.getTime())) return;

//       const hour = date.getHours(); // 0-23
//       const pollutantValue = (row as any)[pollutantKeyForRawData];

//       if (typeof pollutantValue === 'number' && !isNaN(pollutantValue)) {
//         if (!hourlySums[hour]) {
//           hourlySums[hour] = { sum: 0, count: 0 };
//         }
//         hourlySums[hour].sum += pollutantValue;
//         hourlySums[hour].count++;
//       }
//     });

//     let highestHour = -1;
//     let highestAvg = -1;

//     for (const hour in hourlySums) {
//       if (hourlySums[hour].count > 0) {
//         const avg = hourlySums[hour].sum / hourlySums[hour].count;
//         if (avg > highestAvg) {
//           highestAvg = avg;
//           highestHour = parseInt(hour);
//         }
//       }
//     }

//     if (highestHour !== -1) {
//       const formatHour = (h: number) => {
//         if (h === 0) return '12 AM';
//         if (h === 12) return '12 PM';
//         return h > 12 ? `${h - 12} PM` : `${h} AM`;
//       };
//       // For simplicity, showing the peak hour and the hour after it as a range
//       const peakEndHour = (highestHour + 1) % 24;
//       return `${formatHour(highestHour)} - ${formatHour(peakEndHour)}`;
//     }

//     return 'N/A';
//   }, [currentRawData, selectedPollutant]);


//   // Function to determine the line color for a given pollutant key
//   const getLineColor = (pollutantKey: string) => {
//     // Find the index of the pollutant key in our defined list
//     const index = pollutants.findIndex(p => p.key === pollutantKey);
//     // Use modulo to cycle through LINE_COLORS if there are more pollutants than colors
//     return LINE_COLORS[index % LINE_COLORS.length];
//   };

//   // Toggle dark mode state
//   const toggleDarkMode = () => {
//     setIsDarkMode(prev => !prev);
//   };

//   // Conditional Tailwind CSS classes based on dark mode state
//   const themeClasses = isDarkMode
//     ? 'bg-gray-950 text-gray-100' // Darker background
//     : 'bg-gradient-to-br from-blue-50 to-indigo-100 text-gray-800';
//   const cardClasses = isDarkMode ? 'bg-gray-900 shadow-2xl' : 'bg-white shadow-lg'; // Darker cards, more pronounced shadow
//   const headerClasses = isDarkMode ? 'bg-gray-900 shadow-lg' : 'bg-white shadow-sm'; // Darker header
//   const buttonPrimaryClasses = isDarkMode ? 'bg-blue-800 text-white hover:bg-blue-700' : 'bg-blue-600 text-white hover:bg-blue-700'; // Darker blue for primary buttons
//   const buttonSecondaryClasses = isDarkMode ? 'bg-gray-800 text-gray-200 hover:bg-gray-700' : 'bg-gray-100 text-gray-700 hover:bg-blue-50 hover:text-blue-600'; // Darker gray for secondary buttons
//   const buttonActiveClasses = isDarkMode ? 'bg-green-700 text-white shadow-md' : 'bg-green-500 text-white shadow-md'; // Darker green for active buttons
//   const buttonInactiveClasses = isDarkMode ? 'bg-gray-800 text-gray-300 hover:bg-gray-700' : 'bg-white text-gray-700 hover:bg-green-100'; // Darker gray for inactive buttons
//   const buttonRedActiveClasses = isDarkMode ? 'bg-red-700 text-white shadow-md' : 'bg-red-500 text-white shadow-md'; // Darker red for active buttons
//   const buttonRedInactiveClasses = isDarkMode ? 'bg-gray-800 text-gray-300 hover:bg-gray-700' : 'bg-white text-gray-700 hover:bg-red-100'; // Darker gray for inactive red buttons
//   const awarenessBoxClasses = isDarkMode ? 'bg-purple-900 text-purple-300' : 'bg-purple-100 text-purple-800'; // Darker purple for awareness box

//   return (
//     <div className={`min-h-screen font-lato transition-colors duration-300 ${themeClasses}`}>
//       {/* Google Fonts import for Lato */}
//       <style jsx global>{`
//         @import url('https://fonts.googleapis.com/css2?family=Lato:wght@300;400;700&display=swap');
//         body {
//           font-family: 'Lato', sans-serif;
//         }
//       `}</style>
//       {/* Header section of the dashboard */}
//       <header className={`py-4 px-6 flex flex-col sm:flex-row items-center justify-between rounded-b-xl ${headerClasses}`}>
//         <div className="flex items-center space-x-3 mb-4 sm:mb-0">
//            <img
//                 src="./logo-aqi.png"
//                 alt="Sensors capturing data"
//                 className="rounded-lg shadow-md w-20 h-auto object-cover"
//                 onError={(e) => {
//                   const target = e.currentTarget;
//                   target.onerror = null;
//                   target.src = 'https://placehold.co/600x400/CCCCCC/000000?text=Image+Not+Available';
//                 }}
//               />
//           {/* <h1 className="text-3xl font-extrabold">BNU AQI Dashboard</h1> */}
//         </div>
//           <h1 className="text-4xl font-extrabold ml-auto mr-auto text-center text-gray-900 bg-white/20 backdrop-blur-sm px-8 py-4 rounded-2xl shadow-2xl border border-white/30">
//     BNU AQI Dashboard
//   </h1>
//         <div className="flex flex-col sm:flex-row items-center space-y-3 sm:space-y-0 sm:space-x-4">
   
//           {/* Dark Mode Toggle Button */}
//           <button
//             onClick={toggleDarkMode}
//             className={`p-2 rounded-full transition-colors duration-300 ${
//               isDarkMode ? 'bg-gray-800 text-yellow-300' : 'bg-gray-200 text-gray-800'
//             } shadow-md hover:scale-105`}
//             aria-label="Toggle dark mode"
//           >
//             {isDarkMode ? <LucideIcons.Sun size={20} /> : <LucideIcons.Moon size={20} />}
//           </button>
//         </div>
//       </header>




//       <div className={`sticky top-0 z-50 w-full py-3 px-6 flex flex-wrap justify-center gap-4 rounded-xl mx-auto mt-4 max-w-7xl ${cardClasses}`}>
//         {/* School Selection */}
//         <div className="flex-grow flex flex-col items-center sm:flex-row sm:justify-center sm:gap-2">
//           <label htmlFor="school-select" className="font-semibold text-sm mr-2 whitespace-nowrap">School:</label>
//           <select
//             id="school-select"
//             value={selectedSchool}
//             onChange={(e) => setSelectedSchool(e.target.value)}
//             className={`block w-full sm:w-auto py-2 px-3 rounded-md border focus:outline-none focus:ring-2 focus:ring-blue-500
//               ${isDarkMode ? 'bg-gray-700 text-gray-100 border-gray-600' : 'bg-white text-gray-800 border-gray-300'}
//             `}
//           >
//             {schools.map((school) => (
//               <option key={school} value={school}>
//                 {school}
//               </option>
//             ))}
//           </select>
//         </div>

//         {/* Test Space Selection Buttons */}
//         <div className="flex-grow flex flex-col items-center sm:flex-row sm:justify-center sm:gap-2">
//           <span className="font-semibold text-sm mr-2 whitespace-nowrap">Test Space:</span>
//           <div className="flex space-x-2">
//             <button
//               onClick={() => setSelectedTestSpace('plants')}
//               className={`px-3 py-2 text-sm rounded-md flex items-center space-x-1 transition-all duration-300 ${
//                 selectedTestSpace === 'plants' ? buttonActiveClasses : buttonInactiveClasses
//               }`}
//             >
//               <LucideIcons.Leaf size={16} />
//               <span>Plants</span>
//             </button>
//             <button
//               onClick={() => setSelectedTestSpace('no-plants')}
//               className={`px-3 py-2 text-sm rounded-md flex items-center space-x-1 transition-all duration-300 ${
//                 selectedTestSpace === 'no-plants' ? buttonRedActiveClasses : buttonRedInactiveClasses
//               }`}
//             >
//               <LucideIcons.BarChart2 size={16} />
//               <span>No Plants</span>
//             </button>
//           </div>
//         </div>

//         {/* Pollutant Selection Dropdown */}
//         <div className="flex-grow flex flex-col items-center sm:flex-row sm:justify-center sm:gap-2">
//           <label htmlFor="pollutant-select" className="font-semibold text-sm mr-2 whitespace-nowrap">Pollutant:</label>
//           <select
//             id="pollutant-select"
//             value={selectedPollutant}
//             onChange={(e) => setSelectedPollutant(e.target.value)}
//             className={`block w-full sm:w-auto py-2 px-3 rounded-md border focus:outline-none focus:ring-2 focus:ring-blue-500
//               ${isDarkMode ? 'bg-gray-700 text-gray-100 border-gray-600' : 'bg-white text-gray-800 border-gray-300'}
//             `}
//           >
//             {pollutants.map((pollutant) => (
//               <option key={pollutant.key} value={pollutant.key}>
//                 {pollutant.label}
//               </option>
//             ))}
//           </select>
//         </div>

//         {/* Month Selection Dropdown */}
//         <div className="flex-grow flex flex-col items-center sm:flex-row sm:justify-center sm:gap-2">
//           <label htmlFor="month-select" className="font-semibold text-sm mr-2 whitespace-nowrap">Month:</label>
//           <select
//             id="month-select"
//             value={selectedMonth}
//             onChange={(e) => setSelectedMonth(e.target.value)}
//             className={`block w-full sm:w-auto py-2 px-3 rounded-md border focus:outline-none focus:ring-2 focus:ring-blue-500
//               ${isDarkMode ? 'bg-gray-700 text-gray-100 border-gray-600' : 'bg-white text-gray-800 border-gray-300'}
//             `}
//           >
//             {months.map((month) => (
//               <option key={month.key} value={month.key}>
//                 {month.label}
//               </option>
//             ))}
//           </select>
//         </div>
//       </div>

//       {/* Statistics Boxes */}
//       <section className="flex flex-wrap justify-center gap-4 p-6 max-w-7xl mx-auto">
//         <div className={`flex-1 min-w-[180px] max-w-[250px] p-4 rounded-xl ${cardClasses} flex flex-col items-center text-center transition-transform duration-300 hover:scale-105`}>
//           <LucideIcons.Gauge className="text-blue-500 mb-2" size={32} />
//           <h3 className="text-md font-semibold mb-1">Average {selectedPollutantLabel}</h3>
//           <p className="text-3xl font-bold text-blue-600">{avgValue} {getPollutantUnit(selectedPollutant)}</p>
//         </div>
//         <div className={`flex-1 min-w-[180px] max-w-[250px] p-4 rounded-xl ${cardClasses} flex flex-col items-center text-center transition-transform duration-300 hover:scale-105`}>
//           <LucideIcons.ArrowDownCircle className="text-green-500 mb-2" size={32} />
//           <h3 className="text-md font-semibold mb-1">Minimum {selectedPollutantLabel}</h3>
//           <p className="text-3xl font-bold text-green-600">{minValue} {getPollutantUnit(selectedPollutant)}</p>
//         </div>
//         <div className={`flex-1 min-w-[180px] max-w-[250px] p-4 rounded-xl ${cardClasses} flex flex-col items-center text-center transition-transform duration-300 hover:scale-105`}>
//           <LucideIcons.ArrowUpCircle className="text-red-500 mb-2" size={32} />
//           <h3 className="text-md font-semibold mb-1">Maximum {selectedPollutantLabel}</h3>
//           <p className="text-3xl font-bold text-red-600">{maxValue} {getPollutantUnit(selectedPollutant)}</p>
//         </div>
//         {/* New: Analyzed Average Peak Hours Box */}
//         <div className={`flex-1 min-w-[180px] max-w-[250px] p-4 rounded-xl ${cardClasses} flex flex-col items-center text-center transition-transform duration-300 hover:scale-105`}>
//           <LucideIcons.Clock className="text-purple-500 mb-2" size={32} />
//           <h3 className="text-md font-semibold mb-1">Peak Hours ({selectedPollutantLabel})</h3>
//           <p className="text-3xl font-bold text-purple-600">{analyzedPeakHours}</p>
//         </div>
//       </section>

//       {/* Main Content Area with Charts - now full width */}
//       <main className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6 p-6 max-w-7xl mx-auto">
//         {/* Temporal Chart */}
//         <div className={`p-6 rounded-xl ${cardClasses} md:col-span-1`}>
//           <h2 className="text-xl font-bold mb-4 flex items-center space-x-2">
//             <LucideIcons.TrendingUp size={20} className="text-green-500" />
//             <span>Temporal {selectedPollutantLabel} Trend ({selectedSchool}, {selectedMonth})</span>
//           </h2>
//           <ResponsiveContainer width="100%" height={300}>
//             <LineChart data={currentSchoolTemporalData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
//               <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? '#666' : '#e0e0e0'} /> {/* Darker grid */}
//               <XAxis dataKey="weekLabel" tickLine={false} axisLine={false} stroke={isDarkMode ? '#aaa' : '#333'} /> {/* Darker axis labels */}
//               <YAxis label={{ value: selectedPollutantLabel, angle: -90, position: 'insideLeft', fill: isDarkMode ? '#aaa' : '#333' }} tickLine={false} axisLine={false} stroke={isDarkMode ? '#aaa' : '#333'} /> {/* Darker axis labels */}
//               <Tooltip
//                 contentStyle={{ backgroundColor: isDarkMode ? '#222' : '#fff', border: `1px solid ${isDarkMode ? '#444' : '#ccc'}`, borderRadius: '8px', padding: '10px' }}
//                 labelStyle={{ fontWeight: 'bold', color: isDarkMode ? '#eee' : '#333' }}
//                 itemStyle={{ color: isDarkMode ? '#eee' : '#333' }}
//               />
//               <Legend />
//               <Line
//                 type="monotone"
//                 dataKey={selectedPollutant}
//                 stroke={getLineColor(selectedPollutant)}
//                 activeDot={{ r: 8 }}
//                 strokeWidth={2}
//               />
//             </LineChart>
//           </ResponsiveContainer>
//         </div>

//         {/* Pollutant Distribution Pie Chart */}
//         <div className={`p-6 rounded-xl ${cardClasses} md:col-span-1`}>
//           <h2 className="text-xl font-bold mb-4 flex items-center space-x-2">
//             <LucideIcons.PieChart size={20} className="text-orange-500" />
//             <span>Pollutant Distribution ({selectedSchool}, {selectedMonth})</span>
//           </h2>
//           <ResponsiveContainer width="100%" height={300}>
//             <PieChart>
//               <Pie
//                 data={currentSchoolPollutantsData}
//                 cx="50%"
//                 cy="50%"
//                 labelLine={false}
//                 outerRadius={120}
//                 fill="#8884d8"
//                 dataKey="value"
//               >
//                 {currentSchoolPollutantsData.map((entry, index) => (
//                   <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
//                 ))}
//               </Pie>
//               <Tooltip
//                 contentStyle={{ backgroundColor: isDarkMode ? '#222' : '#fff', border: `1px solid ${isDarkMode ? '#444' : '#ccc'}`, borderRadius: '8px', padding: '10px' }}
//                 labelStyle={{ fontWeight: 'bold', color: isDarkMode ? '#eee' : '#333' }}
//                 itemStyle={{ color: isDarkMode ? '#eee' : '#333' }}
//               />
//               <Legend />
//             </PieChart>
//           </ResponsiveContainer>
//         </div>

//         {/* Test Space Pollutant Comparison Chart (All Schools) */}
//         <div className={`p-6 rounded-xl ${cardClasses} md:col-span-2`}>
//           <h2 className="text-xl font-bold mb-4 flex items-center space-x-2">
//             <LucideIcons.BarChart2 size={20} className="text-blue-500" />
//             <span>All Schools {selectedPollutantLabel} Comparison: Plants vs. No Plants ({selectedMonth} Data)</span>
//           </h2>
//           <ResponsiveContainer width="100%" height={300}>
//             <BarChart data={allSchoolsTestSpaceComparisonData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
//               <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? '#666' : '#e0e0e0'} /> {/* Darker grid */}
//               <XAxis dataKey="school" tickLine={false} axisLine={false} stroke={isDarkMode ? '#aaa' : '#333'} /> {/* Darker axis labels */}
//               <YAxis label={{ value: `${selectedPollutantLabel} ${getPollutantUnit(selectedPollutant)}`, angle: -90, position: 'insideLeft', fill: isDarkMode ? '#aaa' : '#333' }} tickLine={false} axisLine={false} stroke={isDarkMode ? '#aaa' : '#333'} /> {/* Darker axis labels */}
//               <Tooltip
//                 contentStyle={{ backgroundColor: isDarkMode ? '#222' : '#fff', border: `1px solid ${isDarkMode ? '#444' : '#ccc'}`, borderRadius: '8px', padding: '10px' }}
//                 labelStyle={{ fontWeight: 'bold', color: isDarkMode ? '#eee' : '#333' }}
//                 itemStyle={{ color: isDarkMode ? '#eee' : '#333' }}
//                 formatter={(value: number) => `${value} ${getPollutantUnit(selectedPollutant)}`} // Add unit to tooltip
//               />
//               <Legend />
//               <Bar dataKey="plants" fill="#4CAF50" name="Plants Avg" radius={[10, 10, 0, 0]} />
//               <Bar dataKey="noPlants" fill="#FFC107" name="No Plants Avg" radius={[10, 10, 0, 0]} />
//             </BarChart>
//           </ResponsiveContainer>
//         </div>
//       </main>

//       {/* New Section: About Our Sensors */}
//       <section className="p-6 max-w-7xl mx-auto">
//         <div className={`flex flex-col md:flex-row gap-6 ${cardClasses}`}>
//           {/* Left div (40%) - Text Content */}
//           <div className="w-full md:w-2/5 p-6 rounded-xl flex flex-col justify-center">
//             <h2 className="text-6xl font-bold mb-4 text-blue-600">About Sensors & Data Collection</h2>
//             <p className="text-lg leading-relaxed text-justify">
//               Our advanced air quality sensors continuously monitor various pollutants in real-time.
//               These sensors are strategically placed in different test spaces, including areas with plants and without,
//               to gather comprehensive data on environmental factors affecting air quality.
//               The data collected helps us analyze trends, identify peak pollution hours,
//               and understand the impact of various interventions, such as the presence of indoor plants.
//               This continuous monitoring is crucial for maintaining a healthy and safe environment for everyone at BNU.
//             </p>
//           </div>
//           {/* Right div (60%) - Image of Sensors */}
//           <div className="w-full md:w-3/5 p-6 rounded-xl flex items-center justify-center">
//             <img
//               src="https://cdn.prod.website-files.com/606ca67e54e3f68fa1be1f6b/608199cf31eaf43fa38b5d83_element_product_only.png"
//               alt="Sensors capturing data"
//               className="rounded-lg shadow-md w-full h-auto object-cover max-h-137"
//               onError={(e) => {
//                 const target = e.currentTarget;
//                 target.onerror = null;
//                 target.src = 'https://placehold.co/600x400/CCCCCC/000000?text=Image+Not+Available';
//               }}
//             />
//           </div>
//         </div>
//       </section>

           
//       <section className="p-6 max-w-7xl mx-auto mt-8">
//         <div className={`flex flex-col md:flex-row gap-6 ${cardClasses} p-6`}>
//           {/* Left div (40%): New Bar Chart for Health Impacts */}
//           <div className="w-full md:w-2/5 p-4 rounded-xl flex flex-col justify-center">
//             <h2 className="text-2xl font-bold mb-4 text-red-500 text-left">Health Impacts of PM2.5</h2> {/* Adjusted to text-left */}
//             {/* Hardcoded Bar Chart based on the image */}
//             <ResponsiveContainer width="100%" height={300}>
//               <BarChart
//                 data={[
//                   { name: 'Chronic Obstructive Pulmonary Disease', percentage: 25 },
//                   { name: 'Stroke', percentage: 20 },
//                   { name: 'Lower Respiratory Infections', percentage: 19 },
//                   { name: 'Ischemic Heart Disease', percentage: 18 },
//                   { name: 'Tracheal, Bronchus, And Lung Cancer', percentage: 18 },
//                   { name: 'Type 2 Diabetes', percentage: 13 },
//                   { name: 'Neonatal Disorders', percentage: 9 },
//                 ]}
//                 layout="vertical" // Make bars horizontal
//                 margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
//               >
//                 {/* Removed CartesianGrid to turn off the grid */}
//                 <XAxis
//                   type="number"
//                   // Removed tickFormatter to remove percentages from X-axis
//                   tickLine={false}
//                   axisLine={false}
//                   stroke={isDarkMode ? '#ccc' : '#333'}
//                   hide={true} // Hide the X-axis completely as values are on bars
//                 />
//                 <YAxis
//                   type="category"
//                   dataKey="name"
//                   tickLine={false}
//                   axisLine={false}
//                   stroke={isDarkMode ? '#ccc' : '#333'}
//                   width={150} // Adjust width to fit long labels
//                   interval={0} // Ensure all labels are shown
//                   // Custom tick to wrap long labels if needed, or adjust width
//                   tick={{
//                     fontSize: 12,
//                     fill: isDarkMode ? '#ccc' : '#333',
                  
//                     width: 140, // Max width for the label
//                   }}
//                   // Added label for Y-axis, aligned and bolded
//                   label={{
//                     value: 'Disease',
//                     angle: -90,
//                     position: 'insideLeft',
//                     fill: isDarkMode ? '#ccc' : '#333',
//                     fontWeight: 'bold', // Make label bold
//                     dy: 50 // Adjust vertical position
//                   }}
//                 />
//                 <Tooltip
//                   contentStyle={{ backgroundColor: isDarkMode ? '#222' : '#fff', border: `1px solid ${isDarkMode ? '#444' : '#ccc'}`, borderRadius: '8px', padding: '10px' }}
//                   labelStyle={{ fontWeight: 'bold', color: isDarkMode ? '#eee' : '#333' }}
//                   itemStyle={{ color: isDarkMode ? '#eee' : '#333' }}
//                   formatter={(value: number) => `${value}%`}
//                 />
//                 <Bar dataKey="percentage" fill="#EF4444" name="Percentage" radius={[5, 5, 0, 0]}> {/* Red color for bars */}
//                   {/* Add LabelList to display percentage next to each bar */}
//                   <LabelList
//                     dataKey="percentage"
//                     position="right" // Position the label to the right of the bar
//                     formatter={(value: number) => `${value}%`} // Format the label as percentage
//                     fill={isDarkMode ? '#eee' : '#333'} // Adjust text color for dark mode
//                     fontSize={12}
//                   />
//                 </Bar>
//               </BarChart>
//             </ResponsiveContainer>
//             <p className="text-sm text-gray-600 dark:text-gray-400 mt-4 text-center">
//               *Data represents approximate percentages of global deaths attributable to PM2.5 exposure for various diseases.
//             </p>
//           </div>

//           {/* Right div (60%): Existing PM2.5 Text and Image */}
//           <div className="w-full md:w-3/5 p-4 rounded-xl flex flex-col justify-center items-center">
//             <h2 className="text-2xl font-bold mb-4 text-red-500 text-center">Understanding PM2.5</h2>
//             <p className="text-lg leading-relaxed text-gray-700 dark:text-gray-300 text-center">
//               PM2.5 particles, with a diameter of 2.5 micrometers or less, are approximately
//               30 times smaller than a human hair, making them a significant yet often
//               unseen threat to air quality.
//             </p>
//             <div className="w-full flex items-center justify-center mt-6">
//               <img
//                 src="./pm25.svg" // Your PM2.5 comparison image
//                 alt="PM2.5 size comparison"
//                 className="rounded-lg shadow-md w-full h-auto object-contain max-h-66"
//               />
//             </div>
//           </div>
//         </div>
//       </section>








//       {/* Footer Section */}
//          {/* Footer Section */}
//       <footer className={`mt-8 py-8 px-6 ${headerClasses} rounded-t-xl`}>
//         <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
//           {/* Section 1: Logo and Initiative Brief */}
//           <div>
//             <div className="flex items-center mb-4">
//               <img
//                 src="./logo-aqi.png"
//                 alt="BNU AQI Logo" // Changed alt text for clarity
//                 className="rounded-lg shadow-md w-20 h-auto object-cover"
//                 onError={(e) => {
//                   const target = e.currentTarget;
//                   target.onerror = null;
//                   target.src = 'https://placehold.co/600x400/CCCCCC/000000?text=Image+Not+Available';
//                 }}
//               />
//             </div>
//             <h3 className="text-2xl font-extrabold">BNU AQI Initiative</h3>
//             <p className="text-sm text-gray-400">
//               Dedicated to monitoring and improving air quality using natural purifiers for a healthier campus environment at Beaconhouse National University.
//             </p>
//           </div>

//           {/* Section 2: About Us, Methodology, Services */}
//           <div>
//             <h3 className="text-lg font-bold mb-4 text-blue-500">Quick Links</h3>
//             <ul className="space-y-2 text-gray-400">
//               <li><a href="/underconstruction" className="hover:text-blue-400 transition-colors duration-200">About Us</a></li>
//               <li><a href="/underconstruction" className="hover:text-blue-400 transition-colors duration-200">Our Methodology</a></li>
//               <li><a href="/underconstruction" className="hover:text-blue-400 transition-colors duration-200">Services</a></li>
//               <li><a href="/underconstruction" className="hover:text-blue-400 transition-colors duration-200">Privacy Policy</a></li>
//             </ul>
//           </div>

//           {/* Section 3: Location, BNU Website Link, Contact */}
//           <div>
//             <h3 className="text-lg font-bold mb-4 text-blue-500">Contact & Location</h3>
//             <ul className="space-y-2 text-gray-400">
//               <li className="flex items-start">
//                 <LucideIcons.MapPin size={20} className="mr-2 flex-shrink-0" />
//                 <span>Beaconhouse National University, <br />13-KM Off Raiwind Road, Lahore, Pakistan</span>
//               </li>
//               <li className="flex items-center">
//                 <LucideIcons.Globe size={20} className="mr-2" />
//                 <a href="https://www.bnu.edu.pk" target="_blank" rel="noopener noreferrer" className="hover:text-blue-400 transition-colors duration-200">BNU Official Website</a>
//               </li>
//               <li className="flex items-center">
//                 <LucideIcons.Mail size={20} className="mr-2" />
//                 <span>info@bnu.edu.pk</span>
//               </li>
//               <li className="flex items-center">
//                 <LucideIcons.Phone size={20} className="mr-2" />
//                 <span>+92-33-60617000</span>
//               </li>
//             </ul>
//           </div>
//         </div>
//         <div className="text-center text-gray-500 text-sm mt-8">
//           &copy; {new Date().getFullYear()} BNU AQI Dashboard. All rights reserved.
//         </div>
//       </footer>
//     </div>
//   );
// }





"use client";
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import * as LucideIcons from 'lucide-react';
import Papa from 'papaparse'; // Import papaparse for CSV parsing
import {
  Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, Pie, Cell, Bar, LabelList
} from 'recharts';
import Image from 'next/image'; // Import Next.js Image component

// Dynamic imports for recharts components (for Next.js app directory SSR compatibility)
const ResponsiveContainer = dynamic(() => import('recharts').then(m => m.ResponsiveContainer), { ssr: false });
const LineChart = dynamic(() => import('recharts').then(m => m.LineChart), { ssr: false });
const PieChart = dynamic(() => import('recharts').then(m => m.PieChart), { ssr: false });
const BarChart = dynamic(() => import('recharts').then(m => m.BarChart), { ssr: false });

// Define the structure of your raw CSV data rows
interface CsvDataRow {
  timestamp: string;
  score: number; // Assuming 'score' is AQI
  temp: number;
  humid: number;
  co2: number;
  voc: number;
  pm25: number;
  pm10: number;
}

// Define the structure for weekly aggregated data
interface WeeklyDataRow {
  weekLabel: string; // e.g., "Jul Week 1"
  avgScore: number;
  avgTemp: number;
  avgHumid: number;
  avgCo2: number;
  avgVoc: number;
  avgPm25: number;
  avgPm10: number;
}

// Define the structure for processed data per school/test space
interface ProcessedSchoolData {
  temporal: WeeklyDataRow[]; // Now holds aggregated weekly data
  pollutants: { name: string; value: number; }[];
  rawData: CsvDataRow[]; // Added to store raw data for peak hour analysis
}

// Helper function to get a simplified week number (1-52) from a Date object
// This is not ISO week, but sufficient for relative weekly grouping within a year
const getWeekNumber = (d: Date): number => {
  const date = new Date(d.getTime());
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + 3 - (date.getDay() + 6) % 7);
  const week1 = new Date(date.getFullYear(), 0, 4);
  return 1 + Math.round(((date.getTime() - week1.getTime()) / 86400000 - 3 + (week1.getDay() + 6) % 7) / 7);
};

// Helper function to aggregate daily CsvDataRow into WeeklyDataRow
// const aggregateDataWeekly = (data: CsvDataRow[]): WeeklyDataRow[] => {
//   const weeklyMap = new Map<string, {
//     sum: { [key: string]: number },
//     count: number,
//     firstDate: Date
//   }>();

//   data.forEach(row => {
//     const date = new Date(row.timestamp);
//     if (isNaN(date.getTime())) {
//       console.warn('Invalid timestamp encountered:', row.timestamp);
//       return;
//     }

//     const year = date.getFullYear();
//     const month = date.toLocaleString('default', { month: 'short' });
//     const week = getWeekNumber(date);
//     const weekLabel = `${month} Week ${week}`;

//     if (!weeklyMap.has(weekLabel)) {
//       weeklyMap.set(weekLabel, {
//         sum: {
//           score: 0, pm25: 0, pm10: 0, co2: 0, voc: 0, temp: 0, humid: 0,
//         },
//         count: 0,
//         firstDate: date
//       });
//     }
//     const entry = weeklyMap.get(weekLabel)!;

//     Object.keys(entry.sum).forEach(key => {
//       entry.sum[key] += (row as any)[key] || 0;
//     });
//     entry.count++;
//   });

//   const aggregated: WeeklyDataRow[] = [];
//   const sortedEntries = Array.from(weeklyMap.entries()).sort(([, a], [, b]) =>
//     a.firstDate.getTime() - b.firstDate.getTime()
//   );

//   sortedEntries.forEach(([weekLabel, entry]) => {
//     aggregated.push({
//       weekLabel,
//       avgScore: entry.sum.score / entry.count,
//       avgPm25: entry.sum.pm25 / entry.count,
//       avgPm10: entry.sum.pm10 / entry.count,
//       avgCo2: entry.sum.co2 / entry.count,
//       avgVoc: entry.sum.voc / entry.count,
//       avgTemp: entry.sum.temp / entry.count,
//       avgHumid: entry.sum.humid / entry.count,
//     });
//   });

//   return aggregated;
// };
// Helper function to aggregate daily CsvDataRow into WeeklyDataRow
const aggregateDataWeekly = (data: CsvDataRow[]): WeeklyDataRow[] => {
  const weeklyMap = new Map<string, {
    sum: { [key: string]: number },
    count: number,
    firstDate: Date
  }>();

  data.forEach(row => {
    const date = new Date(row.timestamp);
    if (isNaN(date.getTime())) {
      console.warn('Invalid timestamp encountered:', row.timestamp);
      return;
    }

    // const year = date.getFullYear(); // Removed unused variable 'year'
    const month = date.toLocaleString('default', { month: 'short' });
    const week = getWeekNumber(date);
    const weekLabel = `${month} Week ${week}`;

    if (!weeklyMap.has(weekLabel)) {
      weeklyMap.set(weekLabel, {
        sum: {
          score: 0, pm25: 0, pm10: 0, co2: 0, voc: 0, temp: 0, humid: 0,
        },
        count: 0,
        firstDate: date
      });
    }
    const entry = weeklyMap.get(weekLabel)!;

    Object.keys(entry.sum).forEach(key => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      entry.sum[key] += (row as any)[key] || 0;
    });
    entry.count++;
  });

  const aggregated: WeeklyDataRow[] = [];
  const sortedEntries = Array.from(weeklyMap.entries()).sort(([, a], [, b]) =>
    a.firstDate.getTime() - b.firstDate.getTime()
  );

  sortedEntries.forEach(([weekLabel, entry]) => {
    aggregated.push({
      weekLabel,
      avgScore: entry.sum.score / entry.count,
      avgPm25: entry.sum.pm25 / entry.count,
      avgPm10: entry.sum.pm10 / entry.count,
      avgCo2: entry.sum.co2 / entry.count,
      avgVoc: entry.sum.voc / entry.count,
      avgTemp: entry.sum.temp / entry.count,
      avgHumid: entry.sum.humid / entry.count,
    });
  });

  return aggregated;
};

// Initial data structure for all schools and test spaces
// This will be populated by fetching and parsing CSVs in useEffect
const initialDataStructure: Record<string, Record<string, ProcessedSchoolData>> = {
  SCIT: {
    'plants': { temporal: [], pollutants: [], rawData: [] },
    'no-plants': { temporal: [], pollutants: [], rawData: [] },
  },
  SLASS: {
    'plants': { temporal: [], pollutants: [], rawData: [] },
    'no-plants': { temporal: [], pollutants: [], rawData: [] },
  },
  SVAD: {
    'plants': { temporal: [], pollutants: [], rawData: [] },
    'no-plants': { temporal: [], pollutants: [], rawData: []  },
  },
  Architecture: {
    'plants': { temporal: [], pollutants: [], rawData: [] },
    'no-plants': { temporal: [], pollutants: [] , rawData: [] },
  },
  BBA: {
    'plants': { temporal: [], pollutants: [], rawData: [] },
    'no-plants': { temporal: [], pollutants: [] , rawData: [] },
  },
  'Sartaj Aziz': {
    'plants': { temporal: [], pollutants: [], rawData: [] },
    'no-plants': { temporal: [], pollutants: [] , rawData: [] },
  },
  'Hostel Block': {
    'plants': { temporal: [], pollutants: [], rawData: [] },
    'no-plants': { temporal: [], pollutants: [] , rawData: [] },
  },
  // IMPORTANT: Add any other schools you have data for here.
  // Example:
  // 'Another School Name': {
  //   'plants': { temporal: [], pollutants: [], rawData: [] },
  //   'no-plants': { temporal: [], pollutants: [], rawData: [] },
  // },
};

// Color palettes for charts
const PIE_COLORS = ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40'];
const LINE_COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#00c49f', '#d0ed57', '#a4de6c'];

const schools = Object.keys(initialDataStructure);
// List of pollutants available for selection in the dropdown, mapping keys to display labels
const pollutants = [
  { key: 'avgScore', label: 'AQI Score' },
  { key: 'avgPm25', label: 'PM2.5' },
  { key: 'avgPm10', label: 'PM10' },
  { key: 'avgCo2', label: 'CO2' },
  { key: 'avgVoc', label: 'VOC' },
  { key: 'avgTemp', label: 'Temperature' },
  { key: 'avgHumid', label: 'Humidity' },
];

const allPossibleMonths = [ // Renamed to clearly indicate all possible months
  { key: 'January', label: 'January' },
  { key: 'February', label: 'February' },
  { key: 'March', label: 'March' },
  { key: 'April', label: 'April' },
  { key: 'May', label: 'May' },
  { key: 'June', label: 'June' },
  { key: 'July', label: 'July' },
  { key: 'August', label: 'August' },
  { key: 'September', label: 'September' },
  { key: 'October', label: 'October' },
  { key: 'November', label: 'November' },
  { key: 'December', label: 'December' },
];

// Helper function to get the unit for a given pollutant key
const getPollutantUnit = (pollutantKey: string): string => {
  switch (pollutantKey) {
    case 'avgScore': return ''; // AQI is a score, no specific unit
    case 'avgPm25': return 'µg/m³';
    case 'avgPm10': return 'µg/m³';
    case 'avgCo2': return 'ppm';
    case 'avgVoc': return 'ppb';
    case 'avgTemp': return '°C';
    case 'avgHumid': return '%';
    default: return '';
  }
};

// Helper function to map selectedPollutant keys to raw data keys
const getRawDataKey = (selectedPollutantKey: string): keyof CsvDataRow => {
  switch (selectedPollutantKey) {
    case 'avgScore': return 'score';
    case 'avgPm25': return 'pm25';
    case 'avgPm10': return 'pm10';
    case 'avgCo2': return 'co2';
    case 'avgVoc': return 'voc';
    case 'avgTemp': return 'temp';
    case 'avgHumid': return 'humid';
    default: return 'score'; // Fallback to score if key not found
  }
};


export default function Home() {
  // State variables for selected school, test space, pollutant, data, and dark mode
  const [selectedSchool, setSelectedSchool] = useState(schools[0]);
  const [selectedTestSpace, setSelectedTestSpace] = useState<'plants' | 'no-plants'>('plants');
  const [selectedPollutant, setSelectedPollutant] = useState('avgScore'); // Default to AQI (score)
  const [selectedMonth, setSelectedMonth] = useState('June'); // Default to June as per your request
  const [data, setData] = useState<Record<string, Record<string, ProcessedSchoolData>>>(initialDataStructure);
  const [allSchoolsTestSpaceComparisonData, setAllSchoolsTestSpaceComparisonData] = useState<any[]>([]); // Renamed for clarity
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [availableMonths, setAvailableMonths] = useState<typeof allPossibleMonths>([]); // New state for available months

  // // Function to fetch and parse CSV data for a given school, test space, and month
  // const fetchCsvData = useCallback(async (schoolName: string, testSpace: 'plants' | 'no-plants', month: string): Promise<CsvDataRow[]> => {
  //   const fileName = `${testSpace === 'plants' ? 'testspace1' : 'testspace2'}${month}.csv`;
  //   const filePath = `/data/${schoolName}/${fileName}`;
  //   try {
  //     const response = await fetch(filePath);
  //     if (!response.ok) {
  //       // console.error(`Failed to fetch ${filePath}: ${response.statusText}.`); // Log for debugging, but don't break flow
  //       return [];
  //     }
  //     const text = await response.text();
  //     return new Promise((resolve, reject) => {
  //       Papa.parse(text, {
  //         header: true,
  //         dynamicTyping: true,
  //         skipEmptyLines: true,
  //         complete: (results) => {
  //           const parsedData: CsvDataRow[] = results.data.filter((row: any) => {
  //             const isValidTimestamp = !isNaN(new Date(row.timestamp).getTime());
  //             const isValidScore = typeof row.score === 'number' && !isNaN(row.score);
  //             return isValidTimestamp && isValidScore;
  //           }).map((row: any) => ({
  //             timestamp: row.timestamp,
  //             score: row.score || 0,
  //             temp: row.temp || 0,
  //             humid: row.humid || 0,
  //             co2: row.co2 || 0,
  //             voc: row.voc || 0,
  //             pm25: row.pm25 || 0,
  //             pm10: row.pm10 || 0,
  //           }));
  //           resolve(parsedData);
  //         },
  //         error: (error: any) => {
  //           console.error(`Error parsing ${filePath}:`, error);
  //           reject(error);
  //         }
  //       });
  //     });
  //   } catch (error) {
  //     console.error(`Error fetching or parsing ${filePath}:`, error);
  //     return [];
  //   }
  // }, []);
// Function to fetch and parse CSV data for a given school, test space, and month
  const fetchCsvData = useCallback(async (schoolName: string, testSpace: 'plants' | 'no-plants', month: string): Promise<CsvDataRow[]> => {
    const fileName = `${testSpace === 'plants' ? 'testspace1' : 'testspace2'}${month}.csv`;
    const filePath = `/data/${schoolName}/${fileName}`;
    try {
      const response = await fetch(filePath);
      if (!response.ok) {
        return [];
      }
      const text = await response.text();
      return new Promise((resolve, reject) => {
        Papa.parse(text, {
          header: true,
          dynamicTyping: true,
          skipEmptyLines: true,
          complete: (results) => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const parsedData: CsvDataRow[] = results.data.filter((row: any) => {
              const isValidTimestamp = !isNaN(new Date(row.timestamp).getTime());
              const isValidScore = typeof row.score === 'number' && !isNaN(row.score);
              return isValidTimestamp && isValidScore;
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
            }).map((row: any) => ({
              timestamp: row.timestamp,
              score: row.score || 0,
              temp: row.temp || 0,
              humid: row.humid || 0,
              co2: row.co2 || 0,
              voc: row.voc || 0,
              pm25: row.pm25 || 0,
              pm10: row.pm10 || 0,
            }));
            resolve(parsedData);
          },
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          error: (error: any) => {
            console.error(`Error parsing ${filePath}:`, error);
            reject(error);
          }
        });
      });
    } catch (error) {
      console.error(`Error fetching or parsing ${filePath}:`, error);
      return [];
    }
  }, []);




  // // New Effect hook to determine available months for the selected school
  // useEffect(() => {
  //   const checkAvailableMonths = async () => {
  //     const foundMonths: typeof allPossibleMonths = [];
  //     for (const month of allPossibleMonths) {
  //       // Check for testspace1 file existence for the selected school and month
  //       const fileName = `testspace1${month.key}.csv`;
  //       const filePath = `/data/${selectedSchool}/${fileName}`;
  //       try {
  //         const response = await fetch(filePath, { method: 'HEAD' }); // Use HEAD request for efficiency
  //         if (response.ok) {
  //           foundMonths.push(month);
  //         }
  //       } catch (error) {
  //         // console.log(`File not found for ${selectedSchool} - ${month.key}:`, error);
  //       }
  //     }
  //     setAvailableMonths(foundMonths);
  //     // If the currently selected month is no longer available, default to the first available month
  //     if (foundMonths.length > 0 && !foundMonths.some(m => m.key === selectedMonth)) {
  //       setSelectedMonth(foundMonths[0].key);
  //     } else if (foundMonths.length === 0) {
  //       setSelectedMonth(''); // No months available
  //     }
  //   };

  //   checkAvailableMonths();
  // }, [selectedSchool, allPossibleMonths, selectedMonth]); // Re-run when selectedSchool changes
// New Effect hook to determine available months for the selected school
  useEffect(() => {
    const checkAvailableMonths = async () => {
      const foundMonths: typeof allPossibleMonths = [];
      for (const month of allPossibleMonths) {
        const fileName = `testspace1${month.key}.csv`;
        const filePath = `/data/${selectedSchool}/${fileName}`;
        try {
          const response = await fetch(filePath, { method: 'HEAD' });
          if (response.ok) {
            foundMonths.push(month);
          }
        } catch { // No error variable needed
          // console.log(`File not found for ${selectedSchool} - ${month.key}:`, error);
        }
      }
      setAvailableMonths(foundMonths);
      if (foundMonths.length > 0 && !foundMonths.some(m => m.key === selectedMonth)) {
        setSelectedMonth(foundMonths[0].key);
      } else if (foundMonths.length === 0) {
        setSelectedMonth('');
      }
    };

    checkAvailableMonths();
  }, [selectedSchool, selectedMonth]); // Removed allPossibleMonths from dependency array as it's a constant





  // Effect hook to load data for the currently selected school, test space, and month
  useEffect(() => {
    const loadCurrentSchoolData = async () => {
      if (!selectedMonth) return; // Don't load if no month is selected

      const rawData = await fetchCsvData(selectedSchool, selectedTestSpace, selectedMonth);
      const aggregatedData = aggregateDataWeekly(rawData);

      setData(prevData => ({
        ...prevData,
        [selectedSchool]: {
          ...prevData[selectedSchool],
          [selectedTestSpace]: {
            temporal: aggregatedData,
            pollutants: rawData.length > 0 ? [
              { name: 'PM2.5', value: rawData.reduce((sum, row) => sum + (row.pm25 || 0), 0) / rawData.length },
              { name: 'PM10', value: rawData.reduce((sum, row) => sum + (row.pm10 || 0), 0) / rawData.length },
              { name: 'CO2', value: rawData.reduce((sum, row) => sum + (row.co2 || 0), 0) / rawData.length },
              { name: 'VOC', value: rawData.reduce((sum, row) => sum + (row.voc || 0), 0) / rawData.length },
            ].filter(p => p.value > 0) : [],
            rawData: rawData,
          },
        },
      }));
    };

    loadCurrentSchoolData();
  }, [selectedSchool, selectedTestSpace, selectedMonth, fetchCsvData]);

  // // Effect hook to load comparison data for 'plants' vs 'no-plants' for the selected pollutant across all schools
  // useEffect(() => {
  //   const loadAllSchoolsComparisonData = async () => {
  //     if (!selectedMonth) return; // Don't load if no month is selected

  //     const pollutantKeyForRawData = getRawDataKey(selectedPollutant);
  //     const comparisonData: any[] = [];

  //     for (const school of schools) {
  //       const plantsDataRaw = await fetchCsvData(school, 'plants', selectedMonth);
  //       const avgPlants = plantsDataRaw.reduce((sum, row) => sum + (row as any)[pollutantKeyForRawData] || 0, 0) / (plantsDataRaw.length || 1);

  //       const noPlantsDataRaw = await fetchCsvData(school, 'no-plants', selectedMonth);
  //       const avgNoPlants = noPlantsDataRaw.reduce((sum, row) => sum + (row as any)[pollutantKeyForRawData] || 0, 0) / (noPlantsDataRaw.length || 1);

  //       comparisonData.push({
  //         school: school,
  //         plants: parseFloat(avgPlants.toFixed(2)),
  //         noPlants: parseFloat(avgNoPlants.toFixed(2))
  //       });
  //     }
  //     setAllSchoolsTestSpaceComparisonData(comparisonData);
  //   };
  //   loadAllSchoolsComparisonData();
  // }, [selectedPollutant, selectedMonth, fetchCsvData, schools]); // Added 'schools' to dependency array


  // Effect hook to load comparison data for 'plants' vs 'no-plants' for the selected pollutant across all schools
  useEffect(() => {
    const loadAllSchoolsComparisonData = async () => {
      if (!selectedMonth) return;

      const pollutantKeyForRawData = getRawDataKey(selectedPollutant);
      const comparisonData: { school: string; plants: number; noPlants: number }[] = []; // Explicitly typed

      for (const school of schools) {
        const plantsDataRaw = await fetchCsvData(school, 'plants', selectedMonth);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const avgPlants = plantsDataRaw.reduce((sum, row) => sum + (row as any)[pollutantKeyForRawData] || 0, 0) / (plantsDataRaw.length || 1);

        const noPlantsDataRaw = await fetchCsvData(school, 'no-plants', selectedMonth);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const avgNoPlants = noPlantsDataRaw.reduce((sum, row) => sum + (row as any)[pollutantKeyForRawData] || 0, 0) / (noPlantsDataRaw.length || 1);

        comparisonData.push({
          school: school,
          plants: parseFloat(avgPlants.toFixed(2)),
          noPlants: parseFloat(avgNoPlants.toFixed(2))
        });
      }
      setAllSchoolsTestSpaceComparisonData(comparisonData);
    };
    loadAllSchoolsComparisonData();
  }, [selectedPollutant, selectedMonth, fetchCsvData]); 

  // Memoized data for the currently selected school and test space
  const currentSchoolTemporalData = useMemo(() => {
    return data[selectedSchool]?.[selectedTestSpace]?.temporal || [];
  }, [data, selectedSchool, selectedTestSpace]);

  // Memoized pollutant distribution data for the currently selected school and test space
  const currentSchoolPollutantsData = useMemo(() => {
    return data[selectedSchool]?.[selectedTestSpace]?.pollutants || [];
  }, [data, selectedSchool, selectedTestSpace]);

  // Memoized raw data for the currently selected school and test space (for peak hour analysis)
  const currentRawData = useMemo(() => {
    return data[selectedSchool]?.[selectedTestSpace]?.rawData || [];
  }, [data, selectedSchool, selectedTestSpace]);

  // Find the selected pollutant's label for display
  const selectedPollutantLabel = useMemo(() => {
    return pollutants.find(p => p.key === selectedPollutant)?.label || selectedPollutant;
  }, [selectedPollutant]);

  // // Calculate Average, Min, Max for the selected pollutant in the current temporal data
  // const { avgValue, minValue, maxValue } = useMemo(() => {
  //   const values = currentSchoolTemporalData.map(row => (row as any)[selectedPollutant])
  //                                           .filter(value => typeof value === 'number' && !isNaN(value));

  //   if (values.length === 0) {
  //     return { avgValue: 0, minValue: 0, maxValue: 0 };
  //   }

  //   const sum = values.reduce((acc, val) => acc + val, 0);
  //   const avg = sum / values.length;
  //   const min = Math.min(...values);
  //   const max = Math.max(...values);

  //   return { avgValue: parseFloat(avg.toFixed(2)), minValue: parseFloat(min.toFixed(2)), maxValue: parseFloat(max.toFixed(2)) };
  // }, [currentSchoolTemporalData, selectedPollutant]);


// Calculate Average, Min, Max for the selected pollutant in the current temporal data
  const { avgValue, minValue, maxValue } = useMemo(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const values = currentSchoolTemporalData.map(row => (row as any)[selectedPollutant])
                                            .filter(value => typeof value === 'number' && !isNaN(value));

    if (values.length === 0) {
      return { avgValue: 0, minValue: 0, maxValue: 0 };
    }

    const sum = values.reduce((acc, val) => acc + val, 0);
    const avg = sum / values.length;
    const min = Math.min(...values);
    const max = Math.max(...values);

    return { avgValue: parseFloat(avg.toFixed(2)), minValue: parseFloat(min.toFixed(2)), maxValue: parseFloat(max.toFixed(2)) };
  }, [currentSchoolTemporalData, selectedPollutant]);


  // // Calculate Analyzed Average Peak Hours for the selected pollutant
  // const analyzedPeakHours = useMemo(() => {
  //   if (currentRawData.length === 0) return 'N/A';

  //   const hourlySums: { [hour: string]: { sum: number; count: number } } = {};
  //   const pollutantKeyForRawData = getRawDataKey(selectedPollutant);

  //   currentRawData.forEach(row => {
  //     const date = new Date(row.timestamp);
  //     if (isNaN(date.getTime())) return;

  //     const hour = date.getHours();
  //     const pollutantValue = (row as any)[pollutantKeyForRawData];

  //     if (typeof pollutantValue === 'number' && !isNaN(pollutantValue)) {
  //       if (!hourlySums[hour]) {
  //         hourlySums[hour] = { sum: 0, count: 0 };
  //       }
  //       hourlySums[hour].sum += pollutantValue;
  //       hourlySums[hour].count++;
  //     }
  //   });

  //   let highestHour = -1;
  //   let highestAvg = -1;

  //   for (const hour in hourlySums) {
  //     if (hourlySums[hour].count > 0) {
  //       const avg = hourlySums[hour].sum / hourlySums[hour].count;
  //       if (avg > highestAvg) {
  //         highestAvg = avg;
  //         highestHour = parseInt(hour);
  //       }
  //     }
  //   }

  //   if (highestHour !== -1) {
  //     const formatHour = (h: number) => {
  //       if (h === 0) return '12 AM';
  //       if (h === 12) return '12 PM';
  //       return h > 12 ? `${h - 12} PM` : `${h} AM`;
  //     };
  //     const peakEndHour = (highestHour + 1) % 24;
  //     return `${formatHour(highestHour)} - ${formatHour(peakEndHour)}`;
  //   }

  //   return 'N/A';
  // }, [currentRawData, selectedPollutant]);
// Calculate Analyzed Average Peak Hours for the selected pollutant
  const analyzedPeakHours = useMemo(() => {
    if (currentRawData.length === 0) return 'N/A';

    const hourlySums: { [hour: string]: { sum: number; count: number } } = {};
    const pollutantKeyForRawData = getRawDataKey(selectedPollutant);

    currentRawData.forEach(row => {
      const date = new Date(row.timestamp);
      if (isNaN(date.getTime())) return;

      const hour = date.getHours();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const pollutantValue: number = (row as any)[pollutantKeyForRawData];

      if (typeof pollutantValue === 'number' && !isNaN(pollutantValue)) {
        if (!hourlySums[hour]) {
          hourlySums[hour] = { sum: 0, count: 0 };
        }
        hourlySums[hour].sum += pollutantValue;
        hourlySums[hour].count++;
      }
    });

    let highestHour = -1;
    let highestAvg = -1;

    for (const hour in hourlySums) {
      if (hourlySums[hour].count > 0) {
        const avg = hourlySums[hour].sum / hourlySums[hour].count;
        if (avg > highestAvg) {
          highestAvg = avg;
          highestHour = parseInt(hour);
        }
      }
    }

    if (highestHour !== -1) {
      const formatHour = (h: number) => {
        if (h === 0) return '12 AM';
        if (h === 12) return '12 PM';
        return h > 12 ? `${h - 12} PM` : `${h} AM`;
      };
      const peakEndHour = (highestHour + 1) % 24;
      return `${formatHour(highestHour)} - ${formatHour(peakEndHour)}`;
    }

    return 'N/A';
  }, [currentRawData, selectedPollutant]);




  // Function to determine the line color for a given pollutant key
  const getLineColor = (pollutantKey: string) => {
    const index = pollutants.findIndex(p => p.key === pollutantKey);
    return LINE_COLORS[index % LINE_COLORS.length];
  };

  // Toggle dark mode state
  const toggleDarkMode = () => {
    setIsDarkMode(prev => !prev);
  };

  // Conditional Tailwind CSS classes based on dark mode state
  const themeClasses = isDarkMode
    ? 'bg-gray-950 text-gray-100'
    : 'bg-gradient-to-br from-blue-50 to-indigo-100 text-gray-800';
  const cardClasses = isDarkMode ? 'bg-gray-900 shadow-2xl' : 'bg-white shadow-lg';
  const headerClasses = isDarkMode ? 'bg-gray-900 shadow-lg' : 'bg-white shadow-sm';
  const buttonActiveClasses = isDarkMode ? 'bg-green-700 text-white shadow-md' : 'bg-green-500 text-white shadow-md';
  const buttonInactiveClasses = isDarkMode ? 'bg-gray-800 text-gray-300 hover:bg-gray-700' : 'bg-white text-gray-700 hover:bg-green-100';
  const buttonRedActiveClasses = isDarkMode ? 'bg-red-700 text-white shadow-md' : 'bg-red-500 text-white shadow-md';
  const buttonRedInactiveClasses = isDarkMode ? 'bg-gray-800 text-gray-300 hover:bg-gray-700' : 'bg-white text-gray-700 hover:bg-red-100';
 

  return (
    <div className={`min-h-screen font-lato transition-colors duration-300 ${themeClasses}`}>
      {/* Google Fonts import for Lato */}
      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=Lato:wght@300;400;700&display=swap');
        body {
          font-family: 'Lato', sans-serif;
        }
      `}</style>
       {/* Header section of the dashboard */}
       <header className={`py-4 px-6 flex flex-col sm:flex-row items-center justify-between rounded-b-xl ${headerClasses}`}>
         <div className="flex items-center space-x-3 mb-4 sm:mb-0">
            {/* <img
                src="./logo-aqi.png"
                alt="Sensors capturing data"
                className="rounded-lg shadow-md w-20 h-auto object-cover"
                onError={(e) => {
                  const target = e.currentTarget;
                  target.onerror = null;
                  target.src = 'https://placehold.co/600x400/CCCCCC/000000?text=Image+Not+Available';
                }}
              /> */}
              <Image
  src="/logo-aqi.png" // Use absolute path from public directory
  alt="BNU AQI Logo"
  className="rounded-lg shadow-md w-20 h-auto object-cover"
  width={80} // Example width
  height={80} // Example height
  priority // For LCP, if this is a critical image
/>
          {/* <h1 className="text-3xl font-extrabold">BNU AQI Dashboard</h1> */}
        </div>
          <h1 className="text-4xl font-extrabold ml-auto mr-auto text-center text-gray-900 bg-white/20 backdrop-blur-sm px-8 py-4 rounded-2xl shadow-2xl border border-white/30">
    BNU AQI Dashboard
  </h1>
        <div className="flex flex-col sm:flex-row items-center space-y-3 sm:space-y-0 sm:space-x-4">
   
          {/* Dark Mode Toggle Button */}
          <button
            onClick={toggleDarkMode}
            className={`p-2 rounded-full transition-colors duration-300 ${
              isDarkMode ? 'bg-gray-800 text-yellow-300' : 'bg-gray-200 text-gray-800'
            } shadow-md hover:scale-105`}
            aria-label="Toggle dark mode"
          >
            {isDarkMode ? <LucideIcons.Sun size={20} /> : <LucideIcons.Moon size={20} />}
          </button>
        </div>
      </header>

      {/* Horizontal Selection Bar */}
      <div className={`sticky top-0 z-50 w-full py-3 px-6 flex flex-wrap justify-center gap-4 rounded-xl mx-auto mt-4 max-w-7xl ${cardClasses}`}>
        {/* School Selection */}
        <div className="flex-grow flex flex-col items-center sm:flex-row sm:justify-center sm:gap-2">
          <label htmlFor="school-select" className="font-semibold text-sm mr-2 whitespace-nowrap">School:</label>
          <select
            id="school-select"
            value={selectedSchool}
            onChange={(e) => setSelectedSchool(e.target.value)}
            className={`block w-full sm:w-auto py-2 px-3 rounded-md border focus:outline-none focus:ring-2 focus:ring-blue-500
              ${isDarkMode ? 'bg-gray-700 text-gray-100 border-gray-600' : 'bg-white text-gray-800 border-gray-300'}
            `}
          >
            {schools.map((school) => (
              <option key={school} value={school}>
                {school}
              </option>
            ))}
          </select>
        </div>

        {/* Test Space Selection Buttons */}
        <div className="flex-grow flex flex-col items-center sm:flex-row sm:justify-center sm:gap-2">
          <span className="font-semibold text-sm mr-2 whitespace-nowrap">Test Space:</span>
          <div className="flex space-x-2">
            <button
              onClick={() => setSelectedTestSpace('plants')}
              className={`px-3 py-2 text-sm rounded-md flex items-center space-x-1 transition-all duration-300 ${
                selectedTestSpace === 'plants' ? buttonActiveClasses : buttonInactiveClasses
              }`}
            >
              <LucideIcons.Leaf size={16} />
              <span>Plants</span>
            </button>
            <button
              onClick={() => setSelectedTestSpace('no-plants')}
              className={`px-3 py-2 text-sm rounded-md flex items-center space-x-1 transition-all duration-300 ${
                selectedTestSpace === 'no-plants' ? buttonRedActiveClasses : buttonRedInactiveClasses
              }`}
            >
              <LucideIcons.BarChart2 size={16} />
              <span>No Plants</span>
            </button>
          </div>
        </div>

        {/* Pollutant Selection Dropdown */}
        <div className="flex-grow flex flex-col items-center sm:flex-row sm:justify-center sm:gap-2">
          <label htmlFor="pollutant-select" className="font-semibold text-sm mr-2 whitespace-nowrap">Pollutant:</label>
          <select
            id="pollutant-select"
            value={selectedPollutant}
            onChange={(e) => setSelectedPollutant(e.target.value)}
            className={`block w-full sm:w-auto py-2 px-3 rounded-md border focus:outline-none focus:ring-2 focus:ring-blue-500
              ${isDarkMode ? 'bg-gray-700 text-gray-100 border-gray-600' : 'bg-white text-gray-800 border-gray-300'}
            `}
          >
            {pollutants.map((pollutant) => (
              <option key={pollutant.key} value={pollutant.key}>
                {pollutant.label}
              </option>
            ))}
          </select>
        </div>

        {/* Month Selection Dropdown - Now dynamic */}
        <div className="flex-grow flex flex-col items-center sm:flex-row sm:justify-center sm:gap-2">
          <label htmlFor="month-select" className="font-semibold text-sm mr-2 whitespace-nowrap">Month:</label>
          <select
            id="month-select"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className={`block w-full sm:w-auto py-2 px-3 rounded-md border focus:outline-none focus:ring-2 focus:ring-blue-500
              ${isDarkMode ? 'bg-gray-700 text-gray-100 border-gray-600' : 'bg-white text-gray-800 border-gray-300'}
            `}
          >
            {availableMonths.length > 0 ? (
              availableMonths.map((month) => (
                <option key={month.key} value={month.key}>
                  {month.label}
                </option>
              ))
            ) : (
              <option value="">No Months Available</option>
            )}
          </select>
        </div>
      </div>

      {/* Statistics Boxes */}
      <section className="flex flex-wrap justify-center gap-4 p-6 max-w-7xl mx-auto">
        <div className={`flex-1 min-w-[180px] max-w-[250px] p-4 rounded-xl ${cardClasses} flex flex-col items-center text-center transition-transform duration-300 hover:scale-105`}>
          <LucideIcons.Gauge className="text-blue-500 mb-2" size={32} />
          <h3 className="text-md font-semibold mb-1">Average {selectedPollutantLabel}</h3>
          <p className="text-3xl font-bold text-blue-600">{avgValue} {getPollutantUnit(selectedPollutant)}</p>
        </div>
        <div className={`flex-1 min-w-[180px] max-w-[250px] p-4 rounded-xl ${cardClasses} flex flex-col items-center text-center transition-transform duration-300 hover:scale-105`}>
          <LucideIcons.ArrowDownCircle className="text-green-500 mb-2" size={32} />
          <h3 className="text-md font-semibold mb-1">Minimum {selectedPollutantLabel}</h3>
          <p className="text-3xl font-bold text-green-600">{minValue} {getPollutantUnit(selectedPollutant)}</p>
        </div>
        <div className={`flex-1 min-w-[180px] max-w-[250px] p-4 rounded-xl ${cardClasses} flex flex-col items-center text-center transition-transform duration-300 hover:scale-105`}>
          <LucideIcons.ArrowUpCircle className="text-red-500 mb-2" size={32} />
          <h3 className="text-md font-semibold mb-1">Maximum {selectedPollutantLabel}</h3>
          <p className="text-3xl font-bold text-red-600">{maxValue} {getPollutantUnit(selectedPollutant)}</p>
        </div>
        {/* New: Analyzed Average Peak Hours Box */}
        <div className={`flex-1 min-w-[180px] max-w-[250px] p-4 rounded-xl ${cardClasses} flex flex-col items-center text-center transition-transform duration-300 hover:scale-105`}>
          <LucideIcons.Clock className="text-purple-500 mb-2" size={32} />
          <h3 className="text-md font-semibold mb-1">Peak Hours ({selectedPollutantLabel})</h3>
          <p className="text-3xl font-bold text-purple-600">{analyzedPeakHours}</p>
        </div>
      </section>

      {/* Main Content Area with Charts - now full width */}
      <main className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6 p-6 max-w-7xl mx-auto">
        {/* Temporal Chart */}
        <div className={`p-6 rounded-xl ${cardClasses} md:col-span-1`}>
          <h2 className="text-xl font-bold mb-4 flex items-center space-x-2">
            <LucideIcons.TrendingUp size={20} className="text-green-500" />
            <span>Temporal {selectedPollutantLabel} Trend ({selectedSchool}, {selectedMonth})</span>
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={currentSchoolTemporalData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? '#666' : '#e0e0e0'} /> {/* Darker grid */}
              <XAxis dataKey="weekLabel" tickLine={false} axisLine={false} stroke={isDarkMode ? '#aaa' : '#333'} /> {/* Darker axis labels */}
              <YAxis label={{ value: selectedPollutantLabel, angle: -90, position: 'insideLeft', fill: isDarkMode ? '#aaa' : '#333' }} tickLine={false} axisLine={false} stroke={isDarkMode ? '#aaa' : '#333'} /> {/* Darker axis labels */}
              <Tooltip
                contentStyle={{ backgroundColor: isDarkMode ? '#222' : '#fff', border: `1px solid ${isDarkMode ? '#444' : '#ccc'}`, borderRadius: '8px', padding: '10px' }}
                labelStyle={{ fontWeight: 'bold', color: isDarkMode ? '#eee' : '#333' }}
                itemStyle={{ color: isDarkMode ? '#eee' : '#333' }}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey={selectedPollutant}
                stroke={getLineColor(selectedPollutant)}
                activeDot={{ r: 8 }}
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Pollutant Distribution Pie Chart */}
        <div className={`p-6 rounded-xl ${cardClasses} md:col-span-1`}>
          <h2 className="text-xl font-bold mb-4 flex items-center space-x-2">
            <LucideIcons.PieChart size={20} className="text-orange-500" />
            <span>Pollutant Distribution ({selectedSchool}, {selectedMonth})</span>
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={currentSchoolPollutantsData}
                cx="50%"
                cy="50%"
                labelLine={false}
                outerRadius={120}
                fill="#8884d8"
                dataKey="value"
              >
                {currentSchoolPollutantsData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ backgroundColor: isDarkMode ? '#222' : '#fff', border: `1px solid ${isDarkMode ? '#444' : '#ccc'}`, borderRadius: '8px', padding: '10px' }}
                labelStyle={{ fontWeight: 'bold', color: isDarkMode ? '#eee' : '#333' }}
                itemStyle={{ color: isDarkMode ? '#eee' : '#333' }}
              />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Test Space Pollutant Comparison Chart (All Schools) */}
        <div className={`p-6 rounded-xl ${cardClasses} md:col-span-2`}>
          <h2 className="text-xl font-bold mb-4 flex items-center space-x-2">
            <LucideIcons.BarChart2 size={20} className="text-blue-500" />
            <span>All Schools {selectedPollutantLabel} Comparison: Plants vs. No Plants ({selectedMonth} Data)</span>
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={allSchoolsTestSpaceComparisonData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? '#666' : '#e0e0e0'} /> {/* Darker grid */}
              <XAxis dataKey="school" tickLine={false} axisLine={false} stroke={isDarkMode ? '#aaa' : '#333'} /> {/* Darker axis labels */}
              <YAxis label={{ value: `${selectedPollutantLabel} ${getPollutantUnit(selectedPollutant)}`, angle: -90, position: 'insideLeft', fill: isDarkMode ? '#aaa' : '#333' }} tickLine={false} axisLine={false} stroke={isDarkMode ? '#aaa' : '#333'} /> {/* Darker axis labels */}
              <Tooltip
                contentStyle={{ backgroundColor: isDarkMode ? '#222' : '#fff', border: `1px solid ${isDarkMode ? '#444' : '#ccc'}`, borderRadius: '8px', padding: '10px' }}
                labelStyle={{ fontWeight: 'bold', color: isDarkMode ? '#eee' : '#333' }}
                itemStyle={{ color: isDarkMode ? '#eee' : '#333' }}
                formatter={(value: number) => `${value} ${getPollutantUnit(selectedPollutant)}`} // Add unit to tooltip
              />
              <Legend />
              <Bar dataKey="plants" fill="#4CAF50" name="Plants Avg" radius={[10, 10, 0, 0]} />
              <Bar dataKey="noPlants" fill="#FFC107" name="No Plants Avg" radius={[10, 10, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </main>

      {/* New Section: About Our Sensors */}
     <section className="p-6 max-w-7xl mx-auto">
         <div className={`flex flex-col md:flex-row gap-6 ${cardClasses}`}>
           {/* Left div (40%) - Text Content */}
           <div className="w-full md:w-2/5 p-6 rounded-xl flex flex-col justify-center">
             <h2 className="text-6xl font-bold mb-4 text-blue-600">About Sensors & Data Collection</h2>
            <p className="text-lg leading-relaxed text-justify">
               Our advanced air quality sensors continuously monitor various pollutants in real-time.
              These sensors are strategically placed in different test spaces, including areas with plants and without,
               to gather comprehensive data on environmental factors affecting air quality.
              The data collected helps us analyze trends, identify peak pollution hours,
              and understand the impact of various interventions, such as the presence of indoor plants.
              This continuous monitoring is crucial for maintaining a healthy and safe environment for everyone at BNU.
             </p>
           </div>
           {/* Right div (60%) - Image of Sensors */}
          <div className="w-full md:w-3/5 p-6 rounded-xl flex items-center justify-center">
             {/* <img
               src="https://cdn.prod.website-files.com/606ca67e54e3f68fa1be1f6b/608199cf31eaf43fa38b5d83_element_product_only.png"
               alt="Sensors capturing data"
               className="rounded-lg shadow-md w-full h-auto object-cover max-h-137"
               onError={(e) => {
                 const target = e.currentTarget;
                 target.onerror = null;
                 target.src = 'https://placehold.co/600x400/CCCCCC/000000?text=Image+Not+Available';
               }}
             /> */}
             <Image
  src="/awair.png"
  alt="Sensors capturing data"
  className="rounded-lg shadow-md w-full h-auto object-cover max-h-137"
  width={600} // Example width
  height={400} // Example height
/>
           </div>
         </div>
       </section>

      {/* New Section: PM2.5 Information */}
      <section className="p-6 max-w-7xl mx-auto mt-8">
        <div className={`flex flex-col md:flex-row gap-6 ${cardClasses} p-6`}>
          {/* Left div (40%): New Bar Chart for Health Impacts */}
          <div className="w-full md:w-2/5 p-4 rounded-xl flex flex-col justify-center">
            <h2 className="text-2xl font-bold mb-4 text-red-500 text-left">Health Impacts of PM2.5</h2>
            {/* Hardcoded Bar Chart based on the image */}
            <ResponsiveContainer width="100%" height={300}>
              <BarChart
                data={[
                  { name: 'Chronic Obstructive Pulmonary Disease', percentage: 25 },
                  { name: 'Stroke', percentage: 20 },
                  { name: 'Lower Respiratory Infections', percentage: 19 },
                  { name: 'Ischemic Heart Disease', percentage: 18 },
                  { name: 'Tracheal, Bronchus, And Lung Cancer', percentage: 18 },
                  { name: 'Type 2 Diabetes', percentage: 13 },
                  { name: 'Neonatal Disorders', percentage: 9 },
                ]}
                layout="vertical"
                margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
              >
                <XAxis
                  type="number"
                  tickLine={false}
                  axisLine={false}
                  stroke={isDarkMode ? '#ccc' : '#333'}
                  hide={true} // Hide the X-axis completely as values are on bars
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  tickLine={false}
                  axisLine={false}
                  stroke={isDarkMode ? '#ccc' : '#333'}
                  width={150}
                  interval={0}
                  tick={{
                    fontSize: 12,
                    fill: isDarkMode ? '#ccc' : '#333',
                    
                    width: 140,
                  }}
                  label={{
                    value: 'Disease',
                    angle: -90,
                    position: 'insideLeft',
                    fill: isDarkMode ? '#ccc' : '#333',
                    fontWeight: 'bold',
                    dy: 50
                  }}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: isDarkMode ? '#222' : '#fff', border: `1px solid ${isDarkMode ? '#444' : '#ccc'}`, borderRadius: '8px', padding: '10px' }}
                  labelStyle={{ fontWeight: 'bold', color: isDarkMode ? '#eee' : '#333' }}
                  itemStyle={{ color: isDarkMode ? '#eee' : '#333' }}
                  formatter={(value: number) => `${value}%`}
                />
                <Bar dataKey="percentage" fill="#EF4444" name="Percentage" radius={[5, 5, 0, 0]}>
                  <LabelList
                    dataKey="percentage"
                    position="right"
                    formatter={(value: number) => `${value}%`}
                    fill={isDarkMode ? '#eee' : '#333'}
                    fontSize={12}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-4 text-center">
              *Data represents approximate percentages of global deaths attributable to PM2.5 exposure for various diseases.
            </p>
          </div>

          {/* Right div (60%): Existing PM2.5 Text and Image */}
          <div className="w-full md:w-3/5 p-4 rounded-xl flex flex-col justify-center items-center">
            <h2 className="text-2xl font-bold mb-4 text-red-500 text-center">Understanding PM2.5</h2>
            <p className="text-lg leading-relaxed text-gray-700 dark:text-gray-300 text-center">
              PM2.5 particles, with a diameter of 2.5 micrometers or less, are approximately
              30 times smaller than a human hair, making them a significant yet often
              unseen threat to air quality.
            </p>
            <div className="w-full flex items-center justify-center mt-6">
              <Image
  src="/pm25.png" // Use absolute path from public directory
  alt="PM2.5 size comparison"
  className="rounded-lg shadow-md w-full h-auto object-contain max-h-66"
  width={800} // Example width
  height={400} // Example height
/>
            </div>
          </div>
        </div>
      </section>



  {/* New Section: Program Leads */}
      <section className="p-6 max-w-7xl mx-auto mt-8">
        <div className={`grid grid-cols-1 md:grid-cols-3 gap-8 ${cardClasses} p-6 rounded-xl`}>
          {/* Heading moved inside the main div */}
          <div className="md:col-span-3 text-center"> {/* This div spans all 3 columns on medium screens and up */}
            <h2 className="text-3xl font-bold mb-8 text-blue-600 dark:text-blue-700">Program Leads</h2>
          </div>
          {/* Profile Card 1 */}
          <div className="flex flex-col items-center text-center p-4 rounded-lg shadow-md">
           <Image
  src="https://static.tossdown.com/bnu/6ac8ea42-c8d3-4df4-9ac0-ef51236d7908.webp"
  alt="Program Lead 1"
  className="rounded-full w-36 h-36 object-cover mb-4 border-4 border-blue-300 dark:border-blue-700"
  width={144} // w-36 is 144px (36 * 4)
  height={144} // h-36 is 144px (36 * 4)
/>
            <h3 className="text-xl font-semibold mb-2 text-gray-800 dark:text-gray-500">Dr. Moeed Yousuf</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
         Dr. Moeed Yusuf, a prominent scholar in Political Science and International Relations,
          has taught at leading institutions including Boston University, LUMS.
           Served as Pakistan’s youngest National Security Adviser and held senior roles at Harvard’s Kennedy School and the U.S.
            Institute of Peace. Author of Brokered Bargaining (Stanford, 2018), currently a Senior Fellow at Harvard’s Belfer Center and policy advisor for the Indoor AQI Program.

   </p>
          </div>

          {/* Profile Card 2 */}
          <div className="flex flex-col items-center text-center p-4 rounded-lg shadow-md">
          <Image
  src="https://static.tossdown.com/bnu/f1250d06-600e-424c-9ce3-5babe8f53949.webp"
  alt="Program Lead 2"
  className="rounded-full w-36 h-36 object-cover mb-4 border-4 border-blue-300 dark:border-blue-700"
  width={144} // w-36 translates to 144px (36 * 4)
  height={144} // h-36 translates to 144px (36 * 4)
/>
            <h3 className="text-xl font-semibold mb-2 text-gray-800 dark:text-gray-500">Dr. Usman Nazir</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Dr. Usman Nazir is Research Scientist and Group Head at Beaconhouse National University’s Center for AI Research. With expertise in satellite imagery and remote sensing, he contributed at LUMS, Oxford & Leeds on poverty mapping, environmental health, and vehicle emissions. He published, earning Facebook CV4GC and Commonwealth Split-Site PhD Scholarship.
            </p>
          </div>

          {/* Profile Card 3 */}
          <div className="flex flex-col items-center text-center p-4 rounded-lg shadow-md">
            <Image
  src="/abubakr.webp" // Corrected path for public directory
  alt="Program Lead 3"
  className="rounded-full w-36 h-36 object-cover mb-4 border-4 border-blue-300 dark:border-blue-700"
  width={144} // Set the width based on w-36
  height={144} // Set the height based on h-36
/>
            <h3 className="text-xl font-semibold mb-2 text-gray-800 dark:text-gray-500">Hafiz Muhammad Abubakar</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
               Associate Researcher and Lead Data Analyst with expertise in statistical modeling, geospatial analysis, and remote sensing.
               Published at NeurIPS, AAAI, ICONIP, and IGARSS on topics including air pollution mapping, flood impact, and waste classification.
              Work focuses on delivering actionable insights that bridge data science with real-world environmental and policy applications.  </p>
          </div>
        </div>
      </section>







      {/* Footer Section */}
      <footer className={`mt-8 py-8 px-6 ${headerClasses} rounded-t-xl`}>
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Section 1: Logo and Initiative Brief */}
          <div>
            <div className="flex items-center mb-4">
              <img
                src="./logo-aqi.png"
                alt="BNU AQI Logo"
                className="rounded-lg shadow-md w-20 h-auto object-cover"
                onError={(e) => {
                  const target = e.currentTarget;
                  target.onerror = null;
                  target.src = 'https://placehold.co/600x400/CCCCCC/000000?text=Image+Not+Available';
                }}
              />
            </div>
            <h3 className="text-2xl font-extrabold">BNU AQI Initiative</h3>
            <p className="text-sm text-gray-400">
              Dedicated to monitoring and improving air quality using natural purifiers for a healthier campus environment at Beaconhouse National University.
            </p>
          </div>

          {/* Section 2: About Us, Methodology, Services */}
          <div>
            <h3 className="text-lg font-bold mb-4 text-blue-500">Quick Links</h3>
            <ul className="space-y-2 text-gray-400">
              <li><a href="/underconstruction" className="hover:text-blue-400 transition-colors duration-200">About Us</a></li>
              <li><a href="/underconstruction" className="hover:text-blue-400 transition-colors duration-200">Our Methodology</a></li>
              <li><a href="/underconstruction" className="hover:text-blue-400 transition-colors duration-200">Services</a></li>
              <li><a href="/underconstruction" className="hover:text-blue-400 transition-colors duration-200">Privacy Policy</a></li>
            </ul>
          </div>

          {/* Section 3: Location, BNU Website Link, Contact */}
          <div>
            <h3 className="text-lg font-bold mb-4 text-blue-500">Contact & Location</h3>
            <ul className="space-y-2 text-gray-400">
              <li className="flex items-start">
                <LucideIcons.MapPin size={20} className="mr-2 flex-shrink-0" />
                <span>Beaconhouse National University, <br />13-KM Off Raiwind Road, Lahore, Pakistan</span>
              </li>
              <li className="flex items-center">
                <LucideIcons.Globe size={20} className="mr-2" />
                <a href="https://www.bnu.edu.pk" target="_blank" rel="noopener noreferrer" className="hover:text-blue-400 transition-colors duration-200">BNU Official Website</a>
              </li>
              <li className="flex items-center">
                <LucideIcons.Mail size={20} className="mr-2" />
                <span>info@bnu.edu.pk</span>
              </li>
              <li className="flex items-center">
                <LucideIcons.Phone size={20} className="mr-2" />
                <span>+92-33-60617000</span>
              </li>
            </ul>
          </div>
        </div>
        <div className="text-center text-gray-500 text-sm mt-8">
          &copy; {new Date().getFullYear()} BNU AQI Dashboard. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
