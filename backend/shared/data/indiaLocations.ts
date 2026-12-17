import type { LocationPoint } from '../types/domain.js';

export interface IndiaStateEntry {
  state: string;
  code: string;
  center: { lat: number; lon: number };
  places: LocationPoint[];
}

export const INDIA_STATES_AND_PLACES: IndiaStateEntry[] = [
  {
    state: 'West Bengal',
    code: 'WB',
    center: { lat: 22.9868, lon: 87.855 },
    places: [
      { name: 'Kolkata', admin1: 'West Bengal', country: 'India', lat: 22.5726, lon: 88.3639, timezone: 'Asia/Kolkata' },
      { name: 'Howrah', admin1: 'West Bengal', country: 'India', lat: 22.5958, lon: 88.2636, timezone: 'Asia/Kolkata' },
      { name: 'Siliguri', admin1: 'West Bengal', country: 'India', lat: 26.7271, lon: 88.3953, timezone: 'Asia/Kolkata' },
      { name: 'Durgapur', admin1: 'West Bengal', country: 'India', lat: 23.5204, lon: 87.3119, timezone: 'Asia/Kolkata' },
      { name: 'Asansol', admin1: 'West Bengal', country: 'India', lat: 23.6739, lon: 86.9524, timezone: 'Asia/Kolkata' },
      { name: 'Kharagpur', admin1: 'West Bengal', country: 'India', lat: 22.346, lon: 87.232, timezone: 'Asia/Kolkata' },
      { name: 'Bardhaman', admin1: 'West Bengal', country: 'India', lat: 23.2324, lon: 87.8615, timezone: 'Asia/Kolkata' },
      { name: 'Darjeeling', admin1: 'West Bengal', country: 'India', lat: 27.041, lon: 88.2663, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Delhi',
    code: 'DL',
    center: { lat: 28.6139, lon: 77.209 },
    places: [
      { name: 'New Delhi', admin1: 'Delhi', country: 'India', lat: 28.6139, lon: 77.209, timezone: 'Asia/Kolkata' },
      { name: 'Dwarka', admin1: 'Delhi', country: 'India', lat: 28.5921, lon: 77.046, timezone: 'Asia/Kolkata' },
      { name: 'Rohini', admin1: 'Delhi', country: 'India', lat: 28.7495, lon: 77.0565, timezone: 'Asia/Kolkata' },
      { name: 'Saket', admin1: 'Delhi', country: 'India', lat: 28.5245, lon: 77.2066, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Maharashtra',
    code: 'MH',
    center: { lat: 19.7515, lon: 75.7139 },
    places: [
      { name: 'Mumbai', admin1: 'Maharashtra', country: 'India', lat: 19.076, lon: 72.8777, timezone: 'Asia/Kolkata' },
      { name: 'Pune', admin1: 'Maharashtra', country: 'India', lat: 18.5204, lon: 73.8567, timezone: 'Asia/Kolkata' },
      { name: 'Nagpur', admin1: 'Maharashtra', country: 'India', lat: 21.1458, lon: 79.0882, timezone: 'Asia/Kolkata' },
      { name: 'Nashik', admin1: 'Maharashtra', country: 'India', lat: 19.9975, lon: 73.7898, timezone: 'Asia/Kolkata' },
      { name: 'Thane', admin1: 'Maharashtra', country: 'India', lat: 19.2183, lon: 72.9781, timezone: 'Asia/Kolkata' },
      { name: 'Chhatrapati Sambhajinagar', admin1: 'Maharashtra', country: 'India', lat: 19.8762, lon: 75.3433, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Karnataka',
    code: 'KA',
    center: { lat: 15.3173, lon: 75.7139 },
    places: [
      { name: 'Bengaluru', admin1: 'Karnataka', country: 'India', lat: 12.9716, lon: 77.5946, timezone: 'Asia/Kolkata' },
      { name: 'Mysuru', admin1: 'Karnataka', country: 'India', lat: 12.2958, lon: 76.6394, timezone: 'Asia/Kolkata' },
      { name: 'Mangaluru', admin1: 'Karnataka', country: 'India', lat: 12.9141, lon: 74.856, timezone: 'Asia/Kolkata' },
      { name: 'Hubballi', admin1: 'Karnataka', country: 'India', lat: 15.3647, lon: 75.124, timezone: 'Asia/Kolkata' },
      { name: 'Belagavi', admin1: 'Karnataka', country: 'India', lat: 15.8497, lon: 74.4977, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Tamil Nadu',
    code: 'TN',
    center: { lat: 11.1271, lon: 78.6569 },
    places: [
      { name: 'Chennai', admin1: 'Tamil Nadu', country: 'India', lat: 13.0827, lon: 80.2707, timezone: 'Asia/Kolkata' },
      { name: 'Coimbatore', admin1: 'Tamil Nadu', country: 'India', lat: 11.0168, lon: 76.9558, timezone: 'Asia/Kolkata' },
      { name: 'Madurai', admin1: 'Tamil Nadu', country: 'India', lat: 9.9252, lon: 78.1198, timezone: 'Asia/Kolkata' },
      { name: 'Tiruchirappalli', admin1: 'Tamil Nadu', country: 'India', lat: 10.7905, lon: 78.7047, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Uttar Pradesh',
    code: 'UP',
    center: { lat: 26.8467, lon: 80.9462 },
    places: [
      { name: 'Lucknow', admin1: 'Uttar Pradesh', country: 'India', lat: 26.8467, lon: 80.9462, timezone: 'Asia/Kolkata' },
      { name: 'Mirzapur', admin1: 'Uttar Pradesh', country: 'India', lat: 25.1449, lon: 82.5653, timezone: 'Asia/Kolkata' },
      { name: 'Gorakhpur', admin1: 'Uttar Pradesh', country: 'India', lat: 26.7606, lon: 83.3732, timezone: 'Asia/Kolkata' },
      { name: 'Bargadwa', admin1: 'Gorakhpur, Uttar Pradesh', country: 'India', lat: 26.8041, lon: 83.3526, timezone: 'Asia/Kolkata' },
      { name: 'Noida', admin1: 'Uttar Pradesh', country: 'India', lat: 28.5355, lon: 77.391, timezone: 'Asia/Kolkata' },
      { name: 'Ghaziabad', admin1: 'Uttar Pradesh', country: 'India', lat: 28.6692, lon: 77.4538, timezone: 'Asia/Kolkata' },
      { name: 'Kanpur', admin1: 'Uttar Pradesh', country: 'India', lat: 26.4499, lon: 80.3319, timezone: 'Asia/Kolkata' },
      { name: 'Varanasi', admin1: 'Uttar Pradesh', country: 'India', lat: 25.3176, lon: 82.9739, timezone: 'Asia/Kolkata' },
      { name: 'Agra', admin1: 'Uttar Pradesh', country: 'India', lat: 27.1767, lon: 78.0081, timezone: 'Asia/Kolkata' },
      { name: 'Prayagraj', admin1: 'Uttar Pradesh', country: 'India', lat: 25.4358, lon: 81.8463, timezone: 'Asia/Kolkata' },
      { name: 'Meerut', admin1: 'Uttar Pradesh', country: 'India', lat: 28.9845, lon: 77.7064, timezone: 'Asia/Kolkata' },
      { name: 'Bareilly', admin1: 'Uttar Pradesh', country: 'India', lat: 28.367, lon: 79.4304, timezone: 'Asia/Kolkata' },
      { name: 'Aligarh', admin1: 'Uttar Pradesh', country: 'India', lat: 27.8974, lon: 78.088, timezone: 'Asia/Kolkata' },
      { name: 'Moradabad', admin1: 'Uttar Pradesh', country: 'India', lat: 28.8386, lon: 78.7733, timezone: 'Asia/Kolkata' },
      { name: 'Ayodhya', admin1: 'Uttar Pradesh', country: 'India', lat: 26.7922, lon: 82.1998, timezone: 'Asia/Kolkata' },
      { name: 'Mathura', admin1: 'Uttar Pradesh', country: 'India', lat: 27.4924, lon: 77.6737, timezone: 'Asia/Kolkata' },
      { name: 'Jhansi', admin1: 'Uttar Pradesh', country: 'India', lat: 25.4484, lon: 78.5685, timezone: 'Asia/Kolkata' },
      { name: 'Pratapgarh', admin1: 'Uttar Pradesh', country: 'India', lat: 25.897, lon: 81.945, timezone: 'Asia/Kolkata' },
      { name: 'Deoria', admin1: 'Uttar Pradesh', country: 'India', lat: 26.5024, lon: 83.7791, timezone: 'Asia/Kolkata' },
      { name: 'Azamgarh', admin1: 'Uttar Pradesh', country: 'India', lat: 26.0737, lon: 83.1859, timezone: 'Asia/Kolkata' },
      { name: 'Jaunpur', admin1: 'Uttar Pradesh', country: 'India', lat: 25.7464, lon: 82.6837, timezone: 'Asia/Kolkata' },
      { name: 'Bhadohi', admin1: 'Uttar Pradesh', country: 'India', lat: 25.3949, lon: 82.5701, timezone: 'Asia/Kolkata' },
      { name: 'Sonbhadra', admin1: 'Uttar Pradesh', country: 'India', lat: 24.6889, lon: 83.0684, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Telangana',
    code: 'TS',
    center: { lat: 18.1124, lon: 79.0193 },
    places: [
      { name: 'Hyderabad', admin1: 'Telangana', country: 'India', lat: 17.385, lon: 78.4867, timezone: 'Asia/Kolkata' },
      { name: 'Warangal', admin1: 'Telangana', country: 'India', lat: 17.9689, lon: 79.5941, timezone: 'Asia/Kolkata' },
      { name: 'Nizamabad', admin1: 'Telangana', country: 'India', lat: 18.6725, lon: 78.0941, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Gujarat',
    code: 'GJ',
    center: { lat: 22.2587, lon: 71.1924 },
    places: [
      { name: 'Ahmedabad', admin1: 'Gujarat', country: 'India', lat: 23.0225, lon: 72.5714, timezone: 'Asia/Kolkata' },
      { name: 'Surat', admin1: 'Gujarat', country: 'India', lat: 21.1702, lon: 72.8311, timezone: 'Asia/Kolkata' },
      { name: 'Vadodara', admin1: 'Gujarat', country: 'India', lat: 22.3072, lon: 73.1812, timezone: 'Asia/Kolkata' },
      { name: 'Rajkot', admin1: 'Gujarat', country: 'India', lat: 22.3039, lon: 70.8022, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Rajasthan',
    code: 'RJ',
    center: { lat: 27.0238, lon: 74.2179 },
    places: [
      { name: 'Jaipur', admin1: 'Rajasthan', country: 'India', lat: 26.9124, lon: 75.7873, timezone: 'Asia/Kolkata' },
      { name: 'Jodhpur', admin1: 'Rajasthan', country: 'India', lat: 26.2389, lon: 73.0243, timezone: 'Asia/Kolkata' },
      { name: 'Udaipur', admin1: 'Rajasthan', country: 'India', lat: 24.5854, lon: 73.7125, timezone: 'Asia/Kolkata' },
      { name: 'Kota', admin1: 'Rajasthan', country: 'India', lat: 25.2138, lon: 75.8648, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Bihar',
    code: 'BR',
    center: { lat: 25.0961, lon: 85.3131 },
    places: [
      { name: 'Patna', admin1: 'Bihar', country: 'India', lat: 25.5941, lon: 85.1376, timezone: 'Asia/Kolkata' },
      { name: 'Gaya', admin1: 'Bihar', country: 'India', lat: 24.7914, lon: 85.0002, timezone: 'Asia/Kolkata' },
      { name: 'Muzaffarpur', admin1: 'Bihar', country: 'India', lat: 26.1209, lon: 85.3647, timezone: 'Asia/Kolkata' },
      { name: 'Bhagalpur', admin1: 'Bihar', country: 'India', lat: 25.2425, lon: 86.9842, timezone: 'Asia/Kolkata' },
      { name: 'Darbhanga', admin1: 'Bihar', country: 'India', lat: 26.1542, lon: 85.8918, timezone: 'Asia/Kolkata' },
      { name: 'Purnia', admin1: 'Bihar', country: 'India', lat: 25.7771, lon: 87.4753, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Madhya Pradesh',
    code: 'MP',
    center: { lat: 22.9734, lon: 78.6569 },
    places: [
      { name: 'Bhopal', admin1: 'Madhya Pradesh', country: 'India', lat: 23.2599, lon: 77.4126, timezone: 'Asia/Kolkata' },
      { name: 'Indore', admin1: 'Madhya Pradesh', country: 'India', lat: 22.7196, lon: 75.8577, timezone: 'Asia/Kolkata' },
      { name: 'Jabalpur', admin1: 'Madhya Pradesh', country: 'India', lat: 23.1815, lon: 79.9864, timezone: 'Asia/Kolkata' },
      { name: 'Gwalior', admin1: 'Madhya Pradesh', country: 'India', lat: 26.2183, lon: 78.1828, timezone: 'Asia/Kolkata' },
      { name: 'Ujjain', admin1: 'Madhya Pradesh', country: 'India', lat: 23.1765, lon: 75.7885, timezone: 'Asia/Kolkata' },
      { name: 'Satna', admin1: 'Madhya Pradesh', country: 'India', lat: 24.5773, lon: 80.8272, timezone: 'Asia/Kolkata' },
      { name: 'Rewa', admin1: 'Madhya Pradesh', country: 'India', lat: 24.5362, lon: 81.3037, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Haryana',
    code: 'HR',
    center: { lat: 29.0588, lon: 76.0856 },
    places: [
      { name: 'Gurugram', admin1: 'Haryana', country: 'India', lat: 28.4595, lon: 77.0266, timezone: 'Asia/Kolkata' },
      { name: 'Faridabad', admin1: 'Haryana', country: 'India', lat: 28.4089, lon: 77.3178, timezone: 'Asia/Kolkata' },
      { name: 'Panipat', admin1: 'Haryana', country: 'India', lat: 29.3909, lon: 76.9635, timezone: 'Asia/Kolkata' },
      { name: 'Hisar', admin1: 'Haryana', country: 'India', lat: 29.1492, lon: 75.7217, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Punjab',
    code: 'PB',
    center: { lat: 31.1471, lon: 75.3412 },
    places: [
      { name: 'Ludhiana', admin1: 'Punjab', country: 'India', lat: 30.901, lon: 75.8573, timezone: 'Asia/Kolkata' },
      { name: 'Amritsar', admin1: 'Punjab', country: 'India', lat: 31.634, lon: 74.8723, timezone: 'Asia/Kolkata' },
      { name: 'Jalandhar', admin1: 'Punjab', country: 'India', lat: 31.326, lon: 75.5762, timezone: 'Asia/Kolkata' },
      { name: 'Patiala', admin1: 'Punjab', country: 'India', lat: 30.3398, lon: 76.3869, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Odisha',
    code: 'OD',
    center: { lat: 20.9517, lon: 85.0985 },
    places: [
      { name: 'Bhubaneswar', admin1: 'Odisha', country: 'India', lat: 20.2961, lon: 85.8245, timezone: 'Asia/Kolkata' },
      { name: 'Cuttack', admin1: 'Odisha', country: 'India', lat: 20.4625, lon: 85.883, timezone: 'Asia/Kolkata' },
      { name: 'Rourkela', admin1: 'Odisha', country: 'India', lat: 22.2604, lon: 84.8536, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Kerala',
    code: 'KL',
    center: { lat: 10.8505, lon: 76.2711 },
    places: [
      { name: 'Kochi', admin1: 'Kerala', country: 'India', lat: 9.9312, lon: 76.2673, timezone: 'Asia/Kolkata' },
      { name: 'Thiruvananthapuram', admin1: 'Kerala', country: 'India', lat: 8.5241, lon: 76.9366, timezone: 'Asia/Kolkata' },
      { name: 'Kozhikode', admin1: 'Kerala', country: 'India', lat: 11.2588, lon: 75.7804, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Assam',
    code: 'AS',
    center: { lat: 26.2006, lon: 92.9376 },
    places: [
      { name: 'Guwahati', admin1: 'Assam', country: 'India', lat: 26.1445, lon: 91.7362, timezone: 'Asia/Kolkata' },
      { name: 'Dibrugarh', admin1: 'Assam', country: 'India', lat: 27.4728, lon: 94.912, timezone: 'Asia/Kolkata' },
      { name: 'Silchar', admin1: 'Assam', country: 'India', lat: 24.8333, lon: 92.7789, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Jharkhand',
    code: 'JH',
    center: { lat: 23.6102, lon: 85.2799 },
    places: [
      { name: 'Ranchi', admin1: 'Jharkhand', country: 'India', lat: 23.3441, lon: 85.3096, timezone: 'Asia/Kolkata' },
      { name: 'Jamshedpur', admin1: 'Jharkhand', country: 'India', lat: 22.8046, lon: 86.2029, timezone: 'Asia/Kolkata' },
      { name: 'Dhanbad', admin1: 'Jharkhand', country: 'India', lat: 23.7957, lon: 86.4304, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Andhra Pradesh',
    code: 'AP',
    center: { lat: 15.9129, lon: 79.74 },
    places: [
      { name: 'Visakhapatnam', admin1: 'Andhra Pradesh', country: 'India', lat: 17.6868, lon: 83.2185, timezone: 'Asia/Kolkata' },
      { name: 'Vijayawada', admin1: 'Andhra Pradesh', country: 'India', lat: 16.5062, lon: 80.648, timezone: 'Asia/Kolkata' },
      { name: 'Tirupati', admin1: 'Andhra Pradesh', country: 'India', lat: 13.6288, lon: 79.4192, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Chhattisgarh',
    code: 'CG',
    center: { lat: 21.2787, lon: 81.8661 },
    places: [
      { name: 'Raipur', admin1: 'Chhattisgarh', country: 'India', lat: 21.2514, lon: 81.6296, timezone: 'Asia/Kolkata' },
      { name: 'Bilaspur', admin1: 'Chhattisgarh', country: 'India', lat: 22.0797, lon: 82.1409, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Uttarakhand',
    code: 'UK',
    center: { lat: 30.0668, lon: 79.0193 },
    places: [
      { name: 'Dehradun', admin1: 'Uttarakhand', country: 'India', lat: 30.3165, lon: 78.0322, timezone: 'Asia/Kolkata' },
      { name: 'Haridwar', admin1: 'Uttarakhand', country: 'India', lat: 29.9457, lon: 78.1642, timezone: 'Asia/Kolkata' },
      { name: 'Haldwani', admin1: 'Uttarakhand', country: 'India', lat: 29.2183, lon: 79.513, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Himachal Pradesh',
    code: 'HP',
    center: { lat: 31.1048, lon: 77.1734 },
    places: [
      { name: 'Shimla', admin1: 'Himachal Pradesh', country: 'India', lat: 31.1048, lon: 77.1734, timezone: 'Asia/Kolkata' },
      { name: 'Dharamshala', admin1: 'Himachal Pradesh', country: 'India', lat: 32.219, lon: 76.3234, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Jammu and Kashmir',
    code: 'JK',
    center: { lat: 33.7782, lon: 76.5762 },
    places: [
      { name: 'Srinagar', admin1: 'Jammu and Kashmir', country: 'India', lat: 34.0837, lon: 74.7973, timezone: 'Asia/Kolkata' },
      { name: 'Jammu', admin1: 'Jammu and Kashmir', country: 'India', lat: 32.7266, lon: 74.857, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Chandigarh',
    code: 'CH',
    center: { lat: 30.7333, lon: 76.7794 },
    places: [
      { name: 'Chandigarh', admin1: 'Chandigarh', country: 'India', lat: 30.7333, lon: 76.7794, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Goa',
    code: 'GA',
    center: { lat: 15.2993, lon: 74.124 },
    places: [
      { name: 'Panaji', admin1: 'Goa', country: 'India', lat: 15.4909, lon: 73.8278, timezone: 'Asia/Kolkata' },
      { name: 'Margao', admin1: 'Goa', country: 'India', lat: 15.2832, lon: 73.9862, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Tripura',
    code: 'TR',
    center: { lat: 23.9408, lon: 91.9882 },
    places: [
      { name: 'Agartala', admin1: 'Tripura', country: 'India', lat: 23.8315, lon: 91.2868, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Meghalaya',
    code: 'ML',
    center: { lat: 25.467, lon: 91.3662 },
    places: [
      { name: 'Shillong', admin1: 'Meghalaya', country: 'India', lat: 25.5788, lon: 91.8933, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Manipur',
    code: 'MN',
    center: { lat: 24.6637, lon: 93.9063 },
    places: [
      { name: 'Imphal', admin1: 'Manipur', country: 'India', lat: 24.817, lon: 93.9368, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Nagaland',
    code: 'NL',
    center: { lat: 26.1584, lon: 94.5624 },
    places: [
      { name: 'Kohima', admin1: 'Nagaland', country: 'India', lat: 25.6751, lon: 94.1086, timezone: 'Asia/Kolkata' },
      { name: 'Dimapur', admin1: 'Nagaland', country: 'India', lat: 25.9091, lon: 93.7266, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Arunachal Pradesh',
    code: 'AR',
    center: { lat: 28.218, lon: 94.7278 },
    places: [
      { name: 'Itanagar', admin1: 'Arunachal Pradesh', country: 'India', lat: 27.0844, lon: 93.6053, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Mizoram',
    code: 'MZ',
    center: { lat: 23.1645, lon: 92.9376 },
    places: [
      { name: 'Aizawl', admin1: 'Mizoram', country: 'India', lat: 23.7271, lon: 92.7176, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Sikkim',
    code: 'SK',
    center: { lat: 27.533, lon: 88.5122 },
    places: [
      { name: 'Gangtok', admin1: 'Sikkim', country: 'India', lat: 27.3314, lon: 88.6138, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Puducherry',
    code: 'PY',
    center: { lat: 11.9416, lon: 79.8083 },
    places: [
      { name: 'Puducherry', admin1: 'Puducherry', country: 'India', lat: 11.9416, lon: 79.8083, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Ladakh',
    code: 'LA',
    center: { lat: 34.1526, lon: 77.5771 },
    places: [
      { name: 'Leh', admin1: 'Ladakh', country: 'India', lat: 34.1526, lon: 77.5771, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Andaman and Nicobar Islands',
    code: 'AN',
    center: { lat: 11.7401, lon: 92.6586 },
    places: [
      { name: 'Sri Vijaya Puram (Port Blair)', admin1: 'Andaman and Nicobar Islands', country: 'India', lat: 11.6234, lon: 92.7265, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Dadra and Nagar Haveli and Daman and Diu',
    code: 'DN',
    center: { lat: 20.1809, lon: 73.0169 },
    places: [
      { name: 'Daman', admin1: 'Dadra and Nagar Haveli and Daman and Diu', country: 'India', lat: 20.3974, lon: 72.8328, timezone: 'Asia/Kolkata' },
      { name: 'Silvassa', admin1: 'Dadra and Nagar Haveli and Daman and Diu', country: 'India', lat: 20.2737, lon: 73.0083, timezone: 'Asia/Kolkata' },
    ],
  },
  {
    state: 'Lakshadweep',
    code: 'LD',
    center: { lat: 10.5667, lon: 72.6417 },
    places: [
      { name: 'Kavaratti', admin1: 'Lakshadweep', country: 'India', lat: 10.5593, lon: 72.6358, timezone: 'Asia/Kolkata' },
    ],
  },
];
