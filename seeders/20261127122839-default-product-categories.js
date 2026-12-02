
'use strict';

const { randomUUID } = require('node:crypto');

const categories = [
  {
    name: 'Motor',
    children: [
      'Pistones',
      'Cilindros',
      'Válvulas',
      'Juntas y empaques',
      'Cigüeñales',
      'Árboles de levas',
      'Rodamientos de motor',
      'Bombas de aceite',
    ],
  },
  {
    name: 'Frenos',
    children: [
      'Pastillas de freno',
      'Discos de freno',
      'Bombas de freno',
      'Cálipers',
      'Mangueras de freno',
      'Kits de reparación de frenos',
    ],
  },
  {
    name: 'Transmisión',
    children: [
      'Cadenas',
      'Piñones',
      'Catalinas',
      'Kits de arrastre',
      'Discos de embrague',
      'Campanas de embrague',
      'Componentes de caja de cambios',
    ],
  },
  {
    name: 'Sistema eléctrico',
    children: [
      'Baterías',
      'Reguladores',
      'Estatores',
      'Sensores',
      'Bobinas de encendido',
      'Motores de arranque',
      'Relés y fusibles',
      'Arneses eléctricos',
      'Bujías',
    ],
  },
  {
    name: 'Electrónica y performance',
    children: [
      'ECU',
      'Quickshifters',
      'Módulos de inyección',
      'Módulos de encendido',
      'Controladores electrónicos',
      'Sensores de performance',
    ],
  },
  {
    name: 'Suspensión y dirección',
    children: [
      'Amortiguadores',
      'Barras de suspensión',
      'Retenes de suspensión',
      'Resortes',
      'Amortiguadores de dirección',
      'Rodamientos de dirección',
    ],
  },
  {
    name: 'Escape',
    children: [
      'Sistemas completos',
      'Silenciadores',
      'Colectores',
      'Accesorios de escape',
    ],
  },
  {
    name: 'Lubricantes y fluidos',
    children: [
      'Aceites de motor',
      'Aceites de suspensión',
      'Líquidos de frenos',
      'Refrigerantes',
      'Lubricantes de cadena',
      'Limpiadores',
    ],
  },
  {
    name: 'Filtros',
    children: [
      'Filtros de aire',
      'Filtros de aceite',
      'Filtros de combustible',
    ],
  },
  {
    name: 'Neumáticos y ruedas',
    children: [
      'Neumáticos',
      'Aros',
      'Válvulas de neumáticos',
      'Rodamientos de rueda',
      'Sensores TPMS',
    ],
  },
  {
    name: 'Carrocería y accesorios',
    children: [
      'Carenados',
      'Protectores de motor',
      'Sliders',
      'Espejos',
      'Manillares',
      'Manetas',
      'Estriberas',
      'Iluminación',
      'Accesorios de carbono',
    ],
  },
  {
    name: 'Herramientas',
    children: [
      'Herramientas manuales',
      'Herramientas de diagnóstico',
      'Torquímetros',
      'Caballetes',
      'Herramientas especializadas',
    ],
  },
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

      const insertCategory = async (
        name,
        slug,
        parentId,
        sortOrder
      ) => {
        await queryInterface.sequelize.query(
          `
          INSERT INTO categories (
            id,
            parent_id,
            name,
            slug,
            sort_order,
            is_active,
            created_at,
            updated_at
          )
          VALUES (
            :id,
            :parentId,
            :name,
            :slug,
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
              parentId,
              name,
              slug,
              sortOrder,
            },
            transaction,
          }
        );

        const [rows] =
          await queryInterface.sequelize.query(
            `
            SELECT id
            FROM categories
            WHERE slug = :slug
            `,
            {
              replacements: { slug },
              transaction,
            }
          );

        return rows[0].id;
      };

      for (const [index, category] of categories.entries()) {

        const parentSlug = generateSlug(category.name);

        const parentId = await insertCategory(
          category.name,
          parentSlug,
          null,
          index
        );

        for (const [childIndex, child] of category.children.entries()) {

          await insertCategory(
            child,
            `${parentSlug}-${generateSlug(child)}`,
            parentId,
            childIndex
          );
        }
      }
    });
  },

  async down() {
    throw new Error(
      'Product categories cannot be removed automatically.'
    );
  },
};
