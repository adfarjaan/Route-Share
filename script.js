// ==================== FIREBASE CONFIG ====================
//  REPLACE THIS ENTIRE BLOCK WITH YOUR FIREBASE CONFIG
const firebaseConfig = {
  apiKey: "AIzaSyBWfV7dSg7a2NmpUvxxr3Tddq5IobXHeC4",
  authDomain: "raahshare-d2a70.firebaseapp.com",
  projectId: "raahshare-d2a70",
  storageBucket: "raahshare-d2a70.firebasestorage.app",
  messagingSenderId: "216325622078",
  appId: "1:216325622078:web:fe82c1d8712a1b9944c46f",
  measurementId: "G-KJMYPCMEXT"
};

// ==================== INITIALIZE FIREBASE ====================
let db;
try {
    firebase.initializeApp(firebaseConfig);
    db = firebase.firestore();
} catch (error) {
    console.error("Firebase init error:", error);
    document.getElementById('app').innerHTML = `
        <div style="text-align: center; padding: 40px;">
            <h2 style="color: #dc2626;"> Firebase Config Error</h2>
            <p style="margin: 16px;">Please replace the firebaseConfig with your actual keys in script.js</p>
        </div>`;
}

// ==================== LOCATION DATA ====================
const locationCoordinates = {
    'Srinagar': { lat: 34.0837, lng: 74.7973 },
    'Sopore': { lat: 34.2859, lng: 74.4723 },
    'Baramulla': { lat: 34.2090, lng: 74.3429 },
    'Pattan': { lat: 34.1606, lng: 74.5566 },
    'Handwara': { lat: 34.3999, lng: 74.2826 },
    'Bandipora': { lat: 34.4173, lng: 74.6430 },
    'Ganderbal': { lat: 34.2160, lng: 74.7745 }
};

const locations = ['Srinagar', 'Sopore', 'Baramulla', 'Pattan', 'Handwara', 'Bandipora', 'Ganderbal'];

const localGoodsData = [
    { id: 'g1', seller: 'Haseena Begum', location: 'Sopore', item: 'Fresh Walnuts (GI Tagged)', quantity: '25 kg', price: '₹450/kg', route: 'Sopore → Srinagar' },
    { id: 'g2', seller: 'Ghulam Nabi', location: 'Baramulla', item: 'Organic Tomatoes', quantity: '50 kg', price: '₹40/kg', route: 'Baramulla → Srinagar' },
    { id: 'g3', seller: 'Fatima Jan', location: 'Sopore', item: 'Dried Apples (Hokh Syun)', quantity: '10 kg', price: '₹600/kg', route: 'Sopore → Srinagar' }
];

// ==================== STATE ====================
let currentPage = 'home';
let userLocation = 'Srinagar';
let trips = [];
let loads = [];
let firebaseReady = false;

// ==================== DISTANCE CALCULATOR ====================
function getDistance(loc1, loc2) {
    const c1 = locationCoordinates[loc1];
    const c2 = locationCoordinates[loc2];
    if (!c1 || !c2) return null;
    const R = 6371;
    const dLat = (c2.lat - c1.lat) * Math.PI / 180;
    const dLng = (c2.lng - c1.lng) * Math.PI / 180;
    const a = Math.sin(dLat/2) ** 2 + Math.cos(c1.lat * Math.PI/180) * Math.cos(c2.lat * Math.PI/180) * Math.sin(dLng/2) ** 2;
    return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)));
}

function formatDate(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

// ==================== REAL-TIME LISTENERS ====================
function setupFirebaseListeners() {
    if (!db) return;

    db.collection('trips').onesnapshot((snapshot) => {
        trips = [];
        snapshot.forEach((doc) => {
            trips.push({ id: doc.id, ...doc.data() });
        });
        if (firebaseReady) render();
    }, (error) => {
        console.error("Trips listener error:", error);
    });

    db.collection('loads').orderBy('createdAt', 'desc').onSnapshot((snapshot) => {
        loads = [];
        snapshot.forEach((doc) => {
            loads.push({ id: doc.id, ...doc.data() });
        });
        if (firebaseReady) render();
    }, (error) => {
        console.error("Loads listener error:", error);
    });

    firebaseReady = true;
    render();
}

// ==================== NAVIGATION ====================
function navigateTo(page) {
    currentPage = page;
    render();
    window.scrollTo(0, 0);
}

// ==================== RENDER ENGINE ====================
function render() {
    if (!firebaseReady) return;
    const app = document.getElementById('app');
    let html = renderNavbar();
    
    if (currentPage === 'home') html += renderHome();
    else if (currentPage === 'driver') html += renderDriverPage();
    else if (currentPage === 'customer') html += renderCustomerPage();
    else if (currentPage === 'goods') html += renderLocalGoods();
    
    app.innerHTML = html;
    attachEvents();
}

function renderNavbar() {
    return `
        <nav style="background: white; box-shadow: 0 2px 8px rgba(0,0,0,0.1); padding: 12px 20px; display: flex; justify-content: space-between; align-items: center; position: sticky; top: 0; z-index: 50;">
            <div style="display: flex; align-items: center; gap: 8px; cursor: pointer;" onclick="navigateTo('home')">
                <span style="font-size: 24px;"></span>
                <span style="font-size: 18px; font-weight: bold;">RaahShare</span>
                <span style="background: #ecfdf5; color: #059669; padding: 2px 8px; border-radius: 12px; font-size: 10px;">KASHMIR</span>
                <span class="live-dot" title="Real-time sync active"></span>
            </div>
            <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
                <a class="${currentPage==='home'?'active':''}" onclick="navigateTo('home')">Home</a>
                <a class="${currentPage==='driver'?'active':''}" onclick="navigateTo('driver')">🚛 Driver</a>
                <a class="${currentPage==='customer'?'active':''}" onclick="navigateTo('customer')">📦 Customer</a>
                <a class="${currentPage==='goods'?'active':''}" onclick="navigateTo('goods')">🥜 Goods</a>
            </div>
        </nav>
    `;
}

// ==================== HOME PAGE ====================
function renderHome() {
    const openTrips = trips.filter(t => t.status === 'open').length;
    const openLoads = loads.filter(l => l.status === 'open').length;
    
    return `
        <div style="max-width: 900px; margin: 0 auto; padding: 30px 20px;">
            <div style="text-align: center; margin-bottom: 40px;">
                <div style="display: inline-block; background: #ecfdf5; color: #059669; padding: 8px 20px; border-radius: 20px; font-size: 14px; margin-bottom: 20px;">
                    📍 Kashmir Valley Logistics Network
                </div>
                <h1 style="font-size: 36px; font-weight: bold; margin-bottom: 12px; line-height: 1.3;">
                    Empty Return Trips?<br><span style="color: #059669;">Not Anymore.</span>
                </h1>
                <p style="font-size: 16px; color: #6b7280; max-width: 500px; margin: 0 auto 24px;">
                    Real-time sync across all devices. Post on one phone, see it instantly on another.
                </p>
                
                <div style="display: inline-flex; align-items: center; gap: 12px; background: white; padding: 12px 20px; border-radius: 16px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); margin-bottom: 20px;">
                    <span style="font-size: 20px;"></span>
                    <select id="userLocationSelect" style="border: none; font-size: 16px; font-weight: 600; outline: none; cursor: pointer; background: white;">
                        ${locations.map(loc => `<option value="${loc}" ${loc === userLocation ? 'selected' : ''}>${loc}</option>`).join('')}
                    </select>
                </div>
                
                <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap;">
                    <button class="btn-primary pulse" style="width: auto; padding: 14px 28px;" onclick="navigateTo('customer')">📦 Find Nearby Trucks</button>
                    <button class="btn-secondary" style="width: auto; padding: 14px 28px;" onclick="navigateTo('driver')">🚛 I Have a Truck</button>
                </div>
            </div>

            <div style="max-width: 600px; margin: 0 auto 30px;">
                <h3 style="font-weight: bold; font-size: 18px; margin-bottom: 12px;">
                    <span class="live-dot"></span> Live Network Activity
                </h3>
                <div class="card">
                    <div style="display: flex; align-items: center; gap: 12px; padding: 12px; background: #f0fdf4; border-radius: 12px; margin-bottom: 8px;">
                        <span style="font-size: 24px;"></span>
                        <div><strong>${openTrips} active trip${openTrips!==1?'s':''}</strong><br><span style="font-size: 13px; color: #6b7280;">Posted by drivers across Kashmir</span></div>
                    </div>
                    <div style="display: flex; align-items: center; gap: 12px; padding: 12px; background: #eff6ff; border-radius: 12px;">
                        <span style="font-size: 24px;"></span>
                        <div><strong>${openLoads} open load${openLoads!==1?'s':''}</strong><br><span style="font-size: 13px; color: #6b7280;">Waiting for trucks</span></div>
                    </div>
                </div>
            </div>

            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px;">
                <div class="card" style="text-align: center;">
                    <div style="font-size: 36px; margin-bottom: 8px;">🔄</div>
                    <h3 style="font-weight: bold; font-size: 16px;">Real-Time Sync</h3>
                    <p style="color: #6b7280; font-size: 13px;">Post on one device, instantly visible on all others.</p>
                </div>
                <div class="card" style="text-align: center;">
                    <div style="font-size: 36px; margin-bottom: 8px;">📍</div>
                    <h3 style="font-weight: bold; font-size: 16px;">Location-Based</h3>
                    <p style="color: #6b7280; font-size: 13px;">See trucks near you with distance in km.</p>
                </div>
                <div class="card" style="text-align: center;">
                    <div style="font-size: 36px; margin-bottom: 8px;">💰</div>
                    <h3 style="font-weight: bold; font-size: 16px;">Split Costs</h3>
                    <p style="color: #6b7280; font-size: 13px;">Save up to 60% using shared return trips.</p>
                </div>
            </div>
        </div>
    `;
}

// ==================== DRIVER PAGE ====================
function renderDriverPage() {
    const driverTrips = trips;
    const totalEarnings = driverTrips.filter(t => t.status !== 'cancelled').reduce((sum, t) => sum + (t.price || 0), 0);
    
    const nearbyLoads = loads.filter(l => {
        if (l.status !== 'open') return false;
        const dist = getDistance(userLocation, l.from);
        return dist !== null && dist <= 50;
    });

    return `
        <div style="max-width: 900px; margin: 0 auto; padding: 30px 20px;">
            <h1 style="font-size: 30px; font-weight: bold; margin-bottom: 6px;">🚛 Driver Dashboard</h1>
            <p style="color: #6b7280; margin-bottom: 24px; font-size: 14px;">
                <span class="live-dot"></span> Real-time sync active - loads appear instantly
            </p>
            
            ${nearbyLoads.length > 0 ? `
                <div class="card" style="background: #eff6ff; border: 2px solid #93c5fd;">
                    <h3 style="font-weight: bold; font-size: 18px; margin-bottom: 12px;">🔔 Loads Near ${userLocation}</h3>
                    ${nearbyLoads.map(load => {
                        const dist = getDistance(userLocation, load.from);
                        return `
                            <div style="display: flex; justify-content: space-between; align-items: center; padding: 12px; background: white; border-radius: 12px; margin-bottom: 8px;">
                                <div>
                                    <strong>${load.from} → ${load.to}</strong>
                                    <div style="font-size: 13px; color: #6b7280;">${load.weight || 'N/A'} | ${load.itemType || 'N/A'} | ₹${load.budget || 0}</div>
                                    <div style="font-size: 12px; color: #6b7280;">By: ${load.customerName || 'Anonymous'}</div>
                                </div>
                                <span class="distance-badge"> ${dist} km</span>
                            </div>`;
                    }).join('')}
                </div>
            ` : ''}

            <div class="card">
                <h3 style="font-weight: bold; font-size: 18px; margin-bottom: 16px;">Post Your Trip</h3>
                <form id="postTripForm" style="display: flex; flex-direction: column; gap: 10px;">
                    <input type="text" class="input-field" id="driverName" placeholder="Your Name" required>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                        <select class="input-field" id="tripFrom" required>
                            <option value="">From</option>
                            ${locations.map(loc => `<option value="${loc}" ${loc===userLocation?'selected':''}>${loc}</option>`).join('')}
                        </select>
                        <select class="input-field" id="tripTo" required>
                            <option value="">To</option>
                            ${locations.map(loc => `<option value="${loc}">${loc}</option>`).join('')}
                        </select>
                    </div>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                        <input type="date" class="input-field" id="tripDate" required>
                        <input type="time" class="input-field" id="tripTime" required>
                    </div>
                    <input type="text" class="input-field" id="tripVehicle" placeholder="Vehicle (e.g., Tata 407)">
                    <input type="text" class="input-field" id="tripCapacity" placeholder="Available Capacity (e.g., 1 ton)">
                    <input type="number" class="input-field" id="tripPrice" placeholder="Price in ₹" required>
                    <input type="text" class="input-field" id="tripNote" placeholder="Note (e.g., Return trip - 60% off!)">
                    <button type="submit" class="btn-primary">🚛 Post Trip</button>
                </form>
            </div>

            <div style="display: flex; justify-content: space-between; align-items: center; margin: 20px 0 12px;">
                <h3 style="font-weight: bold; font-size: 18px;">All Posted Trips</h3>
                <span style="background: #ecfdf5; color: #059669; padding: 4px 12px; border-radius: 12px; font-size: 14px;">💰 ₹${totalEarnings}</span>
            </div>
            
            ${trips.length === 0 ? 
                '<p style="color: #6b7280; text-align: center; padding: 30px; background: white; border-radius: 12px;">No trips posted yet. Be the first!</p>' : 
                trips.map(trip => {
                    const dist = getDistance(userLocation, trip.from);
                    return `
                        <div class="card" style="border-left: 4px solid ${trip.status==='open'?'#059669':'#f59e0b'};">
                            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 10px;">
                                <div>
                                    <strong>${trip.from} → ${trip.to}</strong>
                                    ${trip.driverName ? `<div style="font-size: 12px; color: #6b7280;">Driver: ${trip.driverName}</div>` : ''}
                                    ${dist ? `<span class="distance-badge" style="margin-top: 4px;">📍 ${dist} km</span>` : ''}
                                </div>
                                <span style="background: ${trip.status==='open'?'#dcfce7':'#fef3c7'}; color: ${trip.status==='open'?'#166534':'#92400e'}; padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: 600;">${trip.status.toUpperCase()}</span>
                            </div>
                            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px; font-size: 13px; color: #6b7280;">
                                <div> ${formatDate(trip.date)} |  ${trip.time}</div>
                                <div> ${trip.capacityAvailable || 'N/A'} | 💰 ₹${trip.price || 0}</div>
                            </div>
                            ${trip.note ? `<span style="background: #fff7ed; color: #c2410c; padding: 2px 8px; border-radius: 10px; font-size: 11px; display: inline-block; margin-top: 6px;">${trip.note}</span>` : ''}
                        </div>`;
                }).join('')
            }
        </div>
    `;
}

// ==================== CUSTOMER PAGE ====================
function renderCustomerPage() {
    const nearbyTrips = trips.filter(t => {
        if (t.status !== 'open') return false;
        const dist = getDistance(userLocation, t.from);
        return dist !== null && dist <= 50;
    });

    return `
        <div style="max-width: 900px; margin: 0 auto; padding: 30px 20px;">
            <h1 style="font-size: 30px; font-weight: bold; margin-bottom: 6px;">📦 Customer Dashboard</h1>
            <p style="color: #6b7280; margin-bottom: 24px; font-size: 14px;">
                <span class="live-dot"></span> Post a load - drivers see it instantly
            </p>
            
            <div id="bookingConfirmation"></div>

            <div class="card">
                <h3 style="font-weight: bold; font-size: 18px; margin-bottom: 16px;">Need Something Transported?</h3>
                <form id="postLoadForm" style="display: flex; flex-direction: column; gap: 10px;">
                    <input type="text" class="input-field" id="customerName" placeholder="Your Name" required>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                        <select class="input-field" id="loadFrom" required>
                            <option value="">Pickup From</option>
                            ${locations.map(loc => `<option value="${loc}" ${loc===userLocation?'selected':''}>${loc}</option>`).join('')}
                        </select>
                        <select class="input-field" id="loadTo" required>
                            <option value="">Deliver To</option>
                            ${locations.map(loc => `<option value="${loc}">${loc}</option>`).join('')}
                        </select>
                    </div>
                    <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px;">
                        <input type="date" class="input-field" id="loadDate" required>
                        <input type="text" class="input-field" id="loadWeight" placeholder="Weight (kg)">
                        <input type="number" class="input-field" id="loadBudget" placeholder="Budget ₹">
                    </div>
                    <input type="text" class="input-field" id="loadItem" placeholder="Item Type (e.g., Apple Boxes)">
                    <button type="submit" class="btn-primary"> Post Load Request</button>
                </form>
            </div>

            <h3 style="font-weight: bold; font-size: 18px; margin: 20px 0 12px;">Your Load Requests</h3>
            ${loads.length === 0 ? 
                '<p style="color: #6b7280; text-align: center; padding: 30px; background: white; border-radius: 12px;">No loads posted yet.</p>' :
                loads.map(load => {
                    const matched = trips.filter(trip => 
                        trip.to === load.from && 
                        trip.from === load.to && 
                        trip.date === load.date && 
                        trip.status === 'open'
                    );
                    return `
                        <div class="card" style="cursor: pointer;" id="load-${load.id}">
                            <div onclick="toggleMatch('${load.id}')">
                                <div style="display: flex; justify-content: space-between; align-items: center;">
                                    <div>
                                        <strong>${load.from} → ${load.to}</strong>
                                        <div style="font-size: 13px; color: #6b7280;">${formatDate(load.date)} | ${load.weight || 'N/A'} | ${load.itemType || 'N/A'}</div>
                                        <div style="font-size: 12px; color: #6b7280;">By: ${load.customerName || 'Anonymous'}</div>
                                    </div>
                                    <span style="font-weight: bold; color: #059669;">₹${load.budget || 0}</span>
                                </div>
                                ${matched.length > 0 ? 
                                    `<div style="margin-top: 8px; background: #f0fdf4; padding: 8px 12px; border-radius: 8px; color: #059669; font-size: 13px;">
                                        ✅ ${matched.length} matching trip${matched.length>1?'s':''} - <strong>Click to view</strong>
                                    </div>` : ''}
                            </div>
                            <div id="matching-${load.id}" style="display: none; margin-top: 14px; padding-top: 14px; border-top: 1px solid #e5e7eb;"></div>
                        </div>`;
                }).join('')
            }

            ${nearbyTrips.length > 0 ? `
                <div class="card" style="background: #f0fdf4; border: 2px solid #86efac; margin-top: 20px;">
                    <h3 style="font-weight: bold; margin-bottom: 10px;">🚛 Trucks Near ${userLocation}</h3>
                    ${nearbyTrips.map(trip => {
                        const dist = getDistance(userLocation, trip.from);
                        return `
                            <div style="background: white; padding: 10px; border-radius: 10px; margin-bottom: 8px;">
                                <strong>${trip.from} → ${trip.to}</strong>
                                <span class="distance-badge" style="float: right;"> ${dist} km</span>
                                <div style="font-size: 12px; color: #6b7280;">${trip.vehicle || 'N/A'} | ${trip.capacityAvailable || 'N/A'} | ₹${trip.price || 0}</div>
                                ${trip.note ? `<span style="background: #fff7ed; color: #c2410c; padding: 2px 6px; border-radius: 6px; font-size: 10px;">${trip.note}</span>` : ''}
                            </div>`;
                    }).join('')}
                </div>
            ` : ''}
        </div>
    `;
}

// ==================== LOCAL GOODS PAGE ====================
function renderLocalGoods() {
    return `
        <div style="max-width: 900px; margin: 0 auto; padding: 30px 20px;">
            <div style="text-align: center; margin-bottom: 30px;">
                <h1 style="font-size: 30px; font-weight: bold;">🥜 Local Goods Along Routes</h1>
                <p style="color: #6b7280; margin-top: 6px;">Fresh produce from local growers - pick up during transit</p>
            </div>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px;">
                ${localGoodsData.map(good => {
                    const dist = getDistance(userLocation, good.location);
                    return `
                        <div class="card" style="border-top: 4px solid #f59e0b;">
                            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 10px;">
                                <h3 style="font-weight: bold; font-size: 16px;">${good.item}</h3>
                                ${dist ? `<span class="nearby-badge">📍 ${dist} km</span>` : ''}
                            </div>
                            <div style="color: #6b7280; font-size: 13px; margin-bottom: 12px; line-height: 1.6;">
                                <div> <strong>${good.seller}</strong></div>
                                <div> ${good.location}</div>
                                <div> ${good.quantity}</div>
                                <div> <strong style="color: #059669;">${good.price}</strong></div>
                                <div> ${good.route}</div>
                            </div>
                            <button class="btn-primary" style="font-size: 14px;">Contact Seller</button>
                        </div>`;
                }).join('')}
            </div>
        </div>
    `;
}

// ==================== MATCHING LOGIC ====================
function toggleMatch(loadId) {
    const div = document.getElementById('matching-' + loadId);
    if (!div) return;
    
    if (div.style.display === 'none' || div.style.display === '') {
        const load = loads.find(l => l.id === loadId);
        if (!load) return;
        
        const matched = trips.filter(trip => 
            trip.to === load.from && 
            trip.from === load.to && 
            trip.date === load.date && 
            trip.status === 'open'
        );
        
        if (matched.length === 0) {
            div.innerHTML = `
                <div style="text-align: center; padding: 20px; color: #6b7280;">
                    <span style="font-size: 40px;">🔍</span>
                    <p style="margin-top: 8px;">No matching trips yet.</p>
                    <p style="font-size: 13px;">Waiting for a driver to post a matching return trip...</p>
                </div>`;
        } else {
            div.innerHTML = matched.map(trip => {
                const savingsPercent = load.budget ? Math.round(((load.budget * 2 - (trip.price || 0)) / (load.budget * 2)) * 100) : 0;
                return `
                    <div class="card" style="background: #f0fdf4; border: 2px solid #bbf7d0; margin-bottom: 10px;">
                        <div style="display: flex; justify-content: space-between; align-items: start;">
                            <div style="flex: 1;">
                                <strong style="font-size: 16px;">${trip.from} → ${trip.to}</strong>
                                <div style="font-size: 13px; color: #6b7280; margin-top: 4px;">📅 ${formatDate(trip.date)} | 🕐 ${trip.time}</div>
                                <div style="font-size: 13px; color: #6b7280;">🚛 ${trip.vehicle || 'N/A'} | 📦 ${trip.capacityAvailable || 'N/A'}</div>
                                <div style="font-size: 13px; color: #6b7280;">Driver: ${trip.driverName || 'N/A'}</div>
                                ${trip.note ? `<span style="background: #fff7ed; color: #c2410c; padding: 2px 6px; border-radius: 6px; font-size: 11px;">${trip.note}</span>` : ''}
                            </div>
                            <div style="text-align: right; margin-left: 12px;">
                                <div style="background: #059669; color: white; padding: 6px 10px; border-radius: 8px; font-size: 13px; font-weight: bold; margin-bottom: 8px;">
                                    Save ${savingsPercent}%
                                </div>
                                <div style="font-weight: bold; color: #059669; font-size: 18px;">₹${trip.price || 0}</div>
                                <button class="btn-primary" style="padding: 8px 16px; font-size: 13px; width: auto; margin-top: 8px;" onclick="event.stopPropagation(); bookTrip('${trip.id}', '${loadId}')">
                                    ✅ Book Now
                                </button>
                            </div>
                        </div>
                    </div>`;
            }).join('');
        }
        div.style.display = 'block';
    } else {
        div.style.display = 'none';
    }
}

async function bookTrip(tripId, loadId) {
    if (!db) return alert('Firebase not connected');
    
    const trip = trips.find(t => t.id === tripId);
    if (!trip) return;
    
    try {
        await db.collection('trips').doc(tripId).update({ status: 'booked' });
        
        const savings = 5000 - (trip.price || 0);
        const savingsPercent = Math.round((savings / 5000) * 100);
        
        document.getElementById('bookingConfirmation').innerHTML = `
            <div class="card" style="background: #f0fdf4; border: 2px solid #059669; margin-bottom: 20px;">
                <div style="text-align: center; margin-bottom: 12px;">
                    <span style="font-size: 48px;"></span>
                    <h3 style="color: #059669; font-weight: bold; font-size: 20px;">Booking Confirmed!</h3>
                </div>
                <p style="text-align: center; font-size: 16px; margin-bottom: 16px;"><strong>${trip.from} → ${trip.to}</strong> | ₹${trip.price || 0}</p>
                <div style="background: white; border-radius: 12px; padding: 16px;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                        <span>Without RaahShare:</span><strong>₹5000</strong>
                    </div>
                    <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                        <span>With RaahShare:</span><strong style="color: #059669;">₹${trip.price || 0}</strong>
                    </div>
                    <div style="display: flex; justify-content: space-between; padding-top: 8px; border-top: 2px solid #e5e7eb;">
                        <span>You Save:</span><strong style="color: #059669; font-size: 18px;">₹${savings} (${savingsPercent}%)</strong>
                    </div>
                </div>
                <button class="btn-primary" style="margin-top: 12px;" onclick="document.getElementById('bookingConfirmation').innerHTML=''; navigateTo('customer')">OK</button>
            </div>`;
    } catch (error) {
        alert('Booking failed: ' + error.message);
    }
}

// ==================== EVENT HANDLERS ====================
function attachEvents() {
    const locSelect = document.getElementById('userLocationSelect');
    if (locSelect) {
        locSelect.onchange = function() {
            userLocation = this.value;
            render();
        };
    }

    const tripForm = document.getElementById('postTripForm');
    if (tripForm) {
        tripForm.onsubmit = async function(e) {
            e.preventDefault();
            if (!db) return alert('Firebase not connected. Check your config in script.js.');
            
            const btn = this.querySelector('button[type="submit"]');
            btn.textContent = 'Posting...';
            btn.disabled = true;
            
            const newTrip = {
                driverName: document.getElementById('driverName').value,
                from: document.getElementById('tripFrom').value,
                to: document.getElementById('tripTo').value,
                date: document.getElementById('tripDate').value,
                time: document.getElementById('tripTime').value,
                vehicle: document.getElementById('tripVehicle').value || 'N/A',
                capacityAvailable: document.getElementById('tripCapacity').value || 'N/A',
                price: parseInt(document.getElementById('tripPrice').value) || 0,
                note: document.getElementById('tripNote').value || '',
                status: 'open',
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            };
            
            try {
                await db.collection('trips').add(newTrip);
                tripForm.reset();
                alert('✅ Trip posted! Visible on all devices now.');
            } catch (error) {
                alert(' Error: ' + error.message);
            }
            
            btn.textContent = ' Post Trip';
            btn.disabled = false;
        };
    }

    const loadForm = document.getElementById('postLoadForm');
    if (loadForm) {
        loadForm.onsubmit = async function(e) {
            e.preventDefault();
            if (!db) return alert('Firebase not connected. Check your config in script.js.');
            
            const btn = this.querySelector('button[type="submit"]');
            btn.textContent = 'Posting...';
            btn.disabled = true;
            
            const newLoad = {
                customerName: document.getElementById('customerName').value,
                from: document.getElementById('loadFrom').value,
                to: document.getElementById('loadTo').value,
                date: document.getElementById('loadDate').value,
                weight: document.getElementById('loadWeight').value || 'N/A',
                itemType: document.getElementById('loadItem').value || 'N/A',
                budget: parseInt(document.getElementById('loadBudget').value) || 0,
                status: 'open',
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            };
            
            try {
                await db.collection('loads').add(newLoad);
                loadForm.reset();
                alert('✅ Load posted! Drivers will see it on their phones.');
            } catch (error) {
                alert(' Error: ' + error.message);
            }
            
            btn.textContent = ' Post Load Request';
            btn.disabled = false;
        };
    }
}

// ==================== INIT ====================
setupFirebaseListeners();
console.log("script loaded");
console.log(firebase)
console.log(db)