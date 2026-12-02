
'use strict';

const { randomUUID } = require('node:crypto');

const brands = [
  ['Kawasaki', 'JP'],
  ['Honda', 'JP'],
  ['Yamaha', 'JP'],
  ['Suzuki', 'JP'],
  ['Ducati', 'IT'],
  ['BMW Motorrad', 'DE'],
  ['KTM', 'AT'],
  ['Aprilia', 'IT'],
  ['Triumph', 'GB'],
  ['Harley-Davidson', 'US'],
  ['Indian Motorcycle', 'US'],
  ['MV Agusta', 'IT'],
  ['Moto Guzzi', 'IT'],
  ['Husqvarna', 'SE'],
  ['GasGas', 'ES'],
  ['Royal Enfield', 'IN'],
  ['Bajaj', 'IN'],
  ['TVS', 'IN'],
  ['Hero', 'IN'],
  ['CFMOTO', 'CN'],
  ['Benelli', 'IT'],
  ['QJMotor', 'CN'],
  ['Voge', 'CN'],
  ['Zontes', 'CN'],
  ['Loncin', 'CN'],
  ['Lifan', 'CN'],
  ['Zongshen', 'CN'],
  ['Cyclone', 'CN'],
  ['Kove', 'CN'],
  ['Benda', 'CN'],
  ['Keeway', null],
  ['Kymco', 'TW'],
  ['SYM', 'TW'],
  ['PGO', 'TW'],
  ['Vespa', 'IT'],
  ['Piaggio', 'IT'],
  ['Gilera', 'IT'],
  ['Derbi', 'ES'],
  ['Malaguti', 'IT'],
  ['Beta', 'IT'],
  ['Sherco', 'FR'],
  ['Fantic', 'IT'],
  ['Rieju', 'ES'],
  ['Montesa', 'ES'],
  ['Bimota', 'IT'],
  ['Moto Morini', 'IT'],
  ['SWM', 'IT'],
  ['Mash', 'FR'],
  ['AJP', 'PT'],
  ['TM Racing', 'IT'],
  ['Zero Motorcycles', 'US'],
  ['LiveWire', 'US'],
  ['Energica', 'IT'],
  ['Sur-Ron', 'CN'],
  ['Talaria', 'CN'],
  ['NIU', 'CN'],
  ['Super Soco', 'CN'],
  ['Yadea', 'CN'],
  ['Italika', 'MX'],
  ['AKT', 'CO'],
  ['Auteco', 'CO'],
  ['Ronco', null],
  ['Wanxin', 'CN'],
  ['Jettor', null],
  ['Ssenda', null],
  ['RTM', null],
  ['Nexus', null],
  ['Mavila', null],
  ['Motomel', 'AR'],
  ['Corven', 'AR'],
  ['Brixton', 'AT'],
  ['Hyosung', 'KR'],
  ['Daelim', 'KR'],
  ['Ural', 'RU'],
  ['Jawa', 'CZ'],
  ['Norton', 'GB'],
  ['BSA', 'GB'],
  ['Mutt Motorcycles', 'GB'],
  ['Ariel', 'GB'],
  ['Arch Motorcycle', 'US'],
];

const featuredBrands = [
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
  'Royal Enfield',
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
      for (const [index, brand] of brands.entries()) {
        const [name, countryCode] = brand;

        await queryInterface.sequelize.query(
          `
          INSERT INTO motorcycle_brands (
            id,
            name,
            slug,
            country_code,
            is_featured,
            sort_order,
            is_active,
            created_at,
            updated_at
          )
          VALUES (
            :id,
            :name,
            :slug,
            :countryCode,
            :isFeatured,
            :sortOrder,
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
              countryCode,
              isFeatured: featuredBrands.includes(name),
              sortOrder: index,
            },
            transaction,
          }
        );
      }
    });
  },

  async down() {
    throw new Error(
      'Motorcycle brands cannot be removed automatically.'
    );
  },
};
