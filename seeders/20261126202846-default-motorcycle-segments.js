
'use strict';

const { randomUUID } = require('node:crypto');

const segments = [
  ['Supersport', 'supersport'],
  ['Superbike', 'superbike'],
  ['Sport', 'sport'],
  ['Naked', 'naked'],
  ['Hyper Naked', 'hyper-naked'],
  ['Adventure', 'adventure'],
  ['Sport Touring', 'sport-touring'],
  ['Touring', 'touring'],
  ['Cruiser', 'cruiser'],
  ['Custom', 'custom'],
  ['Cafe Racer', 'cafe-racer'],
  ['Scrambler', 'scrambler'],
  ['Classic', 'classic'],
  ['Retro', 'retro'],
  ['Motocross', 'motocross'],
  ['Enduro', 'enduro'],
  ['Dual Sport', 'dual-sport'],
  ['Supermoto', 'supermoto'],
  ['Trial', 'trial'],
  ['Scooter', 'scooter'],
  ['Maxi Scooter', 'maxi-scooter'],
  ['Underbone', 'underbone'],
  ['Commuter', 'commuter'],
  ['Mini Moto', 'mini-moto'],
  ['Other', 'other'],
];

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      for (const [name, slug] of segments) {
        await queryInterface.sequelize.query(
          `
          INSERT INTO motorcycle_segments (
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
              slug,
            },
            transaction,
          }
        );
      }
    });
  },

  async down() {
    throw new Error(
      'Motorcycle segments cannot be removed automatically.'
    );
  },
};
