// StayFinder Configuration & Sample Dataset
// Update STAYFINDER_CONFIG endpoints when connecting your production backend & Admin Panel.

// This file is also loaded by the server (api/) so prices and rooms are defined only once.
if (typeof window === 'undefined') globalThis.window = {};

window.STAYFINDER_CONFIG = {
  brandName: 'StayFinder',
  whatsappNumber: '919087654321', // International format without '+'.
  whatsappEndpoint: '/api/inquiries/whatsapp',
  adminEnquiryEndpoint: '/api/admin/enquiries',
  popupDelayMs: 5000,
  socialLinks: {
    facebook: 'https://www.facebook.com',
    instagram: 'https://www.instagram.com',
    youtube: 'https://www.youtube.com'
  }
};

const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parse = s => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
// All external photos use WebP format (&fm=webp) for fast loading and crisp visual clarity
const LISTINGS = [
  {
    id: 1,
    title: 'Lakeview Heritage Homestay',
    place: 'Udaipur, Rajasthan',
    type: 'Homestay',
    guests: 4,
    badge: 'Guest Favorite',
    amenities: ['Wi-Fi', 'Home Breakfast', 'Lake View', 'Parking', 'Rooftop Terrace'],
    about: 'A serene family-run haveli overlooking Lake Pichola with hand-carved sandstone arches, sunlit courtyards, and fresh home-cooked Mewari breakfast served on the rooftop.',
    images: [
      'https://images.unsplash.com/photo-1590073242678-70ee3fc28e8e?auto=format&fit=crop&w=1200&q=80&fm=webp',
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=900&q=80&fm=webp',
      'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=900&q=80&fm=webp'
    ],
    rooms: [
      { name: 'Courtyard Room', beds: '1 double bed', price: 2800, booked: new Set() },
      { name: 'Rooftop Lake Suite', beds: '1 king bed + daybed', price: 4600, booked: new Set() }
    ],
    reviews: [
      { name: 'Anaya', stars: 5, text: 'Quiet, spotless, and the sunset over the lake from the rooftop is unforgettable.', date: 'Nov 2026' },
      { name: 'Rohit', stars: 4, text: 'Warm hospitality and wonderful homemade breakfast every morning.', date: 'Oct 2026' }
    ]
  },
  {
    id: 2,
    title: 'Pine Ridge Cedar Cabin',
    place: 'Manali, Himachal Pradesh',
    type: 'Cabin',
    guests: 6,
    badge: 'Superhost',
    amenities: ['Room Heater', 'Full Kitchen', 'Mountain View', 'Wi-Fi', 'Fireplace'],
    about: 'Handcrafted deodar-wood cabin perched above the apple orchards and pine tree line, featuring panoramic Himalayan ridge views, a stone fireplace, and wraparound deck.',
    images: [
      'https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=1200&q=80&fm=webp',
      'https://images.unsplash.com/photo-1542718610-a1d656d1884c?auto=format&fit=crop&w=900&q=80&fm=webp',
      'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80&fm=webp'
    ],
    rooms: [
      { name: 'Whole Cedar Cabin', beds: '3 queen beds', price: 7200, booked: new Set() }
    ],
    reviews: [
      { name: 'Meera', stars: 5, text: 'Misty pines outside, crackling fireplace inside. Pure peace.', date: 'Dec 2026' },
      { name: 'Kabir', stars: 5, text: 'Seamless check-in, super cozy heating, and incredible mountain air.', date: 'Nov 2026' },
      { name: 'Tara', stars: 4, text: 'Scenic hillside location—definitely worth taking a local cab up.', date: 'Oct 2026' }
    ]
  },
  {
    id: 3,
    title: 'Emerald Backwater Houseboat',
    place: 'Alleppey, Kerala',
    type: 'Boat',
    guests: 4,
    badge: 'All Meals Included',
    amenities: ['All Meals', 'Air Conditioning', 'Sun Deck', 'Local Guide', 'Lagoon View'],
    about: 'Traditional kettuvallam crafted from jackfruit wood and coir, gliding gently through palm-fringed canals with an onboard chef preparing fresh coastal delicacies.',
    images: [
      'https://images.unsplash.com/photo-1593693397690-362cb9666fc2?auto=format&fit=crop&w=1200&q=80&fm=webp',
      'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=900&q=80&fm=webp',
      'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=900&q=80&fm=webp'
    ],
    rooms: [
      { name: 'Canal View Suite 1', beds: '1 double bed', price: 5400, booked: new Set() },
      { name: 'Twin Deck Cabin 2', beds: '2 single beds', price: 5000, booked: new Set() }
    ],
    reviews: [
      { name: 'Isha', stars: 5, text: 'Fresh karimeen every meal and tranquil emerald waters all day long.', date: 'Nov 2026' },
      { name: 'Dev', stars: 4, text: 'So relaxing watching village life drift past from the upper deck.', date: 'Sep 2026' }
    ]
  },
  {
    id: 4,
    title: 'Botanical Garden Studio',
    place: 'Pune, Maharashtra',
    type: 'Apartment',
    guests: 2,
    badge: 'Work-Ready',
    amenities: ['High-Speed Wi-Fi', 'AC', 'Ergonomic Desk', 'Kitchenette', 'Balcony'],
    about: 'Sun-dappled minimalist studio surrounded by lush tropical foliage in Koregaon Park, equipped with a dedicated ergonomic workstation and peaceful green balcony.',
    images: [
      'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80&fm=webp',
      'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80&fm=webp',
      'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=900&q=80&fm=webp'
    ],
    rooms: [
      { name: 'Garden Balcony Studio', beds: '1 queen bed', price: 2200, booked: new Set() }
    ],
    reviews: [
      { name: 'Nikhil', stars: 4, text: 'Blazing-fast Wi-Fi, ergonomic chair, and quiet tree-lined street.', date: 'Dec 2026' },
      { name: 'Sana', stars: 4, text: 'Compact, thoughtfully designed, and spotless.', date: 'Nov 2026' }
    ]
  },
  {
    id: 5,
    title: 'Misty Tea Estate Bungalow',
    place: 'Darjeeling, West Bengal',
    type: 'Bungalow',
    guests: 5,
    badge: 'Heritage Pick',
    amenities: ['Estate Breakfast', 'Botanical Garden', 'Mountain View', 'Parking', 'Tea Tasting'],
    about: 'Restored 1920s heritage planter bungalow set amidst rolling organic tea gardens with Kanchenjunga views, manicured lawns, and private first-flush tea tastings.',
    images: [
      'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=80&fm=webp',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80&fm=webp',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=80&fm=webp'
    ],
    rooms: [
      { name: 'Garden Verandah Room', beds: '1 double bed', price: 3900, booked: new Set() },
      { name: 'Planter Grand Suite', beds: '1 king bed', price: 6100, booked: new Set() },
      { name: 'Orchid Attic Room', beds: '2 single beds', price: 3200, booked: new Set() }
    ],
    reviews: [
      { name: 'Priya', stars: 5, text: 'Waking up to mist over the tea slopes with fresh Darjeeling tea was magic.', date: 'Dec 2026' },
      { name: 'Arjun', stars: 5, text: 'Attentive staff and peaceful gardens all around.', date: 'Nov 2026' }
    ]
  },
  {
    id: 6,
    title: 'Palm Cove Beach Shack',
    place: 'Gokarna, Karnataka',
    type: 'Cabin',
    guests: 3,
    badge: 'Steps to Beach',
    amenities: ['Beach Access', 'Sea Breeze', 'Wi-Fi', 'Organic Cafe', 'Hammocks'],
    about: 'Breezy coastal timber cottage tucked beneath swaying coconut palms just thirty steps from Kudle Beach, complete with shaded hammocks and a slow-living cafe.',
    images: [
      'https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?auto=format&fit=crop&w=1200&q=80&fm=webp',
      'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=900&q=80&fm=webp',
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80&fm=webp'
    ],
    rooms: [
      { name: 'Ocean Breeze Shack', beds: '1 double + 1 single bed', price: 1800, booked: new Set() }
    ],
    reviews: [
      { name: 'Zoya', stars: 4, text: 'Fall asleep to the sound of waves. Simple, soulful, and clean.', date: 'Nov 2026' },
      { name: 'Aman', stars: 4, text: 'Unbeatable proximity to the beach and great sunset vibes.', date: 'Oct 2026' }
    ]
  },
  {
    id: 7,
    title: 'Rainforest Coffee Villa',
    place: 'Coorg, Karnataka',
    type: 'Villa',
    guests: 6,
    badge: 'Eco Sanctuary',
    amenities: ['Private Plunge Pool', 'Coffee Plantation', 'Wi-Fi', 'Breakfast', 'Bonfire'],
    about: 'Contemporary glass-and-laterite villa nestled inside a 40-acre shade-grown coffee and cardamom estate, featuring an infinity plunge pool overlooking misty valleys.',
    images: [
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80&fm=webp',
      'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=900&q=80&fm=webp',
      'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=900&q=80&fm=webp'
    ],
    rooms: [
      { name: 'Canopy Pool Villa', beds: '2 king beds + 1 queen', price: 8400, booked: new Set() }
    ],
    reviews: [
      { name: 'Kavya', stars: 5, text: 'Surrounded by emerald greenery and birdsong. Truly restorative.', date: 'Dec 2026' },
      { name: 'Siddharth', stars: 5, text: 'Morning estate walk followed by fresh filter coffee on the deck was 10/10.', date: 'Nov 2026' }
    ]
  },
  {
    id: 8,
    title: 'Ganges Riverside Sanctuary',
    place: 'Rishikesh, Uttarakhand',
    type: 'Retreat',
    guests: 4,
    badge: 'Wellness Stay',
    amenities: ['Yoga Deck', 'River View', 'Organic Meals', 'Wi-Fi', 'Meditation Garden'],
    about: 'Tranquil stone-and-bamboo riverside retreat near Tapovan with private meditation pavilions, lush herbal gardens, and soothing views of the emerald Ganges.',
    images: [
      'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=80&fm=webp',
      'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=900&q=80&fm=webp',
      'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=900&q=80&fm=webp'
    ],
    rooms: [
      { name: 'Lotus River Suite', beds: '1 king bed', price: 4200, booked: new Set() },
      { name: 'Bamboo Garden Room', beds: '1 queen bed', price: 3100, booked: new Set() }
    ],
    reviews: [
      { name: 'Rhea', stars: 5, text: 'The morning yoga deck facing the river is pure serenity.', date: 'Dec 2026' },
      { name: 'Vikram', stars: 5, text: 'Calm energy, nourishing vegetarian meals, and spotless rooms.', date: 'Nov 2026' }
    ]
  }
];

if (typeof module !== 'undefined') module.exports = { LISTINGS };
