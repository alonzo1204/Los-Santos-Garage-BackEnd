
'use strict';

const { randomUUID } = require('node:crypto');

const brands = [
  // OEM
  'Kawasaki',
  'Honda',
  'Yamaha',
  'Suzuki',
  'Ducati',
  'BMW Motorrad',
  'KTM',
  'Aprilia',
  'Triumph',
  'CFMOTO',
  'Bajaj',
  'TVS',

  // Brakes
  'Brembo',
  'Nissin',
  'Tokico',
  'EBC Brakes',
  'Galfer',
  'SBS',
  'Accossato',
  'Braking',
  'HEL Performance',
  'Goodridge',

  // Suspension
  'Öhlins',
  'Showa',
  'KYB',
  'WP Suspension',
  'Hyperpro',
  'K-Tech',
  'YSS',
  'Andreani',

  // Transmission
  'DID',
  'RK',
  'EK Chain',
  'Supersprox',
  'Vortex',
  'Renthal',
  'JT Sprockets',
  'Sunstar',
  'AFAM',

  // Filters
  'K&N',
  'DNA Filters',
  'BMC',
  'Sprint Filter',
  'Hiflofiltro',

  // Electrical
  'NGK',
  'Denso',
  'Bosch',
  'Yuasa',
  'Shindengen',
  'Motobatt',
  'Shorai',
  'Electrosport',

  // Engine
  'Wiseco',
  'JE Pistons',
  'Vertex',
  'Athena',
  'Cometic',
  'Hot Cams',
  'ProX',

  // Electronics and performance
  'Dynojet',
  'Woolich Racing',
  'HealTech',
  'Rapid Bike',
  'Translogic',
  'HM Quickshifter',
  'FT ECU',
  'aRacer',

  // Exhaust
  'Akrapovic',
  'SC-Project',
  'Arrow',
  'Yoshimura',
  'Austin Racing',
  'Vandemon',
  'Termignoni',
  'Mivv',
  'LeoVince',
  'Two Brothers Racing',

  // Lubricants
  'Motul',
  'Liqui Moly',
  'Castrol',
  'Mobil',
  'Shell',
  'Ipone',
  'Maxima',
  'Bel-Ray',
  'Repsol',
  'Putoline',

  // Tires
  'Pirelli',
  'Michelin',
  'Dunlop',
  'Bridgestone',
  'Metzeler',
  'Continental',
  'Maxxis',

  // Accessories
  'R&G Racing',
  'Puig',
  'Evotech Performance',
  'T-Rex Racing',
  'GB Racing',
  'Rizoma',
  'LighTech',
  'Bonamici Racing',
  'Gilles Tooling',
  'Domino',
  'Quad Lock',

  // Tools
  'Motion Pro',
  'Park Tool',
  'Snap-on',
  'Beta Tools',
  'Teng Tools',
  'Launch',
  'Autel',
  'Texa',
];

const generateSlug = (value) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {

      for (const name of brands) {
        await queryInterface.sequelize.query(
          `
          INSERT INTO product_brands (
            id,
            name,
            slug,
            is_active,
            created_at,
            updated_at
          )
          VALUES (
            :id,
            :name,
            :slug,
            true,
            CURRENT_TIMESTAMP,
            CURRENT_TIMESTAMP
          )
          ON CONFLICT (slug) DO NOTHING
          `,
          {
            replacements: {
              id: randomUUID(),
              name,
              slug: generateSlug(name),
            },
            transaction,
          }
        );
      }
    });
  },

  async down() {
    throw new Error(
      'Product brands cannot be removed automatically.'
    );
  },
};
