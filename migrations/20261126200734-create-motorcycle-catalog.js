
'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {

      const options = { transaction };

      const id = () => ({
        type: Sequelize.UUID,
        primaryKey: true,
        allowNull: false,
      });

      const timestamps = () => ({
        created_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
        },
        updated_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
        },
      });

      const active = () => ({
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      });

      const foreignKey = (table, nullable = false) => ({
        type: Sequelize.UUID,
        allowNull: nullable,
        references: {
          model: table,
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      });

      // =====================================
      // MOTORCYCLE BRANDS
      // =====================================

      await queryInterface.createTable(
        'motorcycle_brands',
        {
          id: id(),

          name: {
            type: Sequelize.STRING(100),
            allowNull: false,
          },

          slug: {
            type: Sequelize.STRING(120),
            allowNull: false,
            unique: true,
          },

          country_code: {
            type: Sequelize.STRING(2),
            allowNull: true,
          },

          logo_url: {
            type: Sequelize.TEXT,
            allowNull: true,
          },

          website_url: {
            type: Sequelize.TEXT,
            allowNull: true,
          },

          description: {
            type: Sequelize.TEXT,
            allowNull: true,
          },

          is_featured: {
            type: Sequelize.BOOLEAN,
            allowNull: false,
            defaultValue: false,
          },

          sort_order: {
            type: Sequelize.INTEGER,
            allowNull: false,
            defaultValue: 0,
          },

          is_active: active(),

          ...timestamps(),
        },
        options
      );

      // =====================================
      // MOTORCYCLE SEGMENTS
      // =====================================

      await queryInterface.createTable(
        'motorcycle_segments',
        {
          id: id(),

          name: {
            type: Sequelize.STRING(100),
            allowNull: false,
          },

          slug: {
            type: Sequelize.STRING(120),
            allowNull: false,
            unique: true,
          },

          description: {
            type: Sequelize.TEXT,
            allowNull: true,
          },

          is_active: active(),

          ...timestamps(),
        },
        options
      );

      // =====================================
      // MOTORCYCLE MODELS
      // =====================================

      await queryInterface.createTable(
        'motorcycle_models',
        {
          id: id(),

          brand_id: foreignKey('motorcycle_brands'),

          segment_id: foreignKey(
            'motorcycle_segments',
            true
          ),

          name: {
            type: Sequelize.STRING(150),
            allowNull: false,
          },

          slug: {
            type: Sequelize.STRING(180),
            allowNull: false,
          },

          description: {
            type: Sequelize.TEXT,
            allowNull: true,
          },

          image_url: {
            type: Sequelize.TEXT,
            allowNull: true,
          },

          is_active: active(),

          ...timestamps(),
        },
        options
      );

      await queryInterface.addConstraint(
        'motorcycle_models',
        {
          fields: ['brand_id', 'slug'],
          type: 'unique',
          name: 'uq_motorcycle_models_brand_slug',
          transaction,
        }
      );

      await queryInterface.addIndex(
        'motorcycle_models',
        ['segment_id'],
        options
      );

      // =====================================
      // MOTORCYCLE GENERATIONS
      // =====================================

      await queryInterface.createTable(
        'motorcycle_generations',
        {
          id: id(),

          model_id: foreignKey('motorcycle_models'),

          name: {
            type: Sequelize.STRING(150),
            allowNull: false,
          },

          slug: {
            type: Sequelize.STRING(180),
            allowNull: false,
          },

          manufacturer_code: {
            type: Sequelize.STRING(100),
            allowNull: true,
          },

          year_from: {
            type: Sequelize.SMALLINT,
            allowNull: false,
          },

          year_to: {
            type: Sequelize.SMALLINT,
            allowNull: true,
          },

          description: {
            type: Sequelize.TEXT,
            allowNull: true,
          },

          image_url: {
            type: Sequelize.TEXT,
            allowNull: true,
          },

          is_active: active(),

          ...timestamps(),
        },
        options
      );

      await queryInterface.addConstraint(
        'motorcycle_generations',
        {
          fields: ['model_id', 'slug'],
          type: 'unique',
          name: 'uq_motorcycle_generations_model_slug',
          transaction,
        }
      );

      // =====================================
      // MOTORCYCLE VARIANTS
      // =====================================

      await queryInterface.createTable(
        'motorcycle_variants',
        {
          id: id(),

          generation_id: foreignKey(
            'motorcycle_generations'
          ),

          name: {
            type: Sequelize.STRING(150),
            allowNull: false,
          },

          slug: {
            type: Sequelize.STRING(180),
            allowNull: false,
          },

          manufacturer_code: {
            type: Sequelize.STRING(100),
            allowNull: true,
          },

          engine_code: {
            type: Sequelize.STRING(100),
            allowNull: true,
          },

          displacement_cc: {
            type: Sequelize.INTEGER,
            allowNull: true,
          },

          cylinder_count: {
            type: Sequelize.SMALLINT,
            allowNull: true,
          },

          fuel_type: {
            type: Sequelize.STRING(30),
            allowNull: false,
            defaultValue: 'GASOLINE',
          },

          transmission_type: {
            type: Sequelize.STRING(30),
            allowNull: true,
          },

          has_abs: {
            type: Sequelize.BOOLEAN,
            allowNull: true,
          },

          market: {
            type: Sequelize.STRING(30),
            allowNull: false,
            defaultValue: 'UNSPECIFIED',
          },

          year_from: {
            type: Sequelize.SMALLINT,
            allowNull: false,
          },

          year_to: {
            type: Sequelize.SMALLINT,
            allowNull: true,
          },

          specifications: {
            type: Sequelize.JSONB,
            allowNull: false,
            defaultValue: {},
          },

          description: {
            type: Sequelize.TEXT,
            allowNull: true,
          },

          image_url: {
            type: Sequelize.TEXT,
            allowNull: true,
          },

          is_active: active(),

          ...timestamps(),
        },
        options
      );

      await queryInterface.addConstraint(
        'motorcycle_variants',
        {
          fields: [
            'generation_id',
            'slug',
            'market',
          ],
          type: 'unique',
          name: 'uq_motorcycle_variants_identity',
          transaction,
        }
      );

      // =====================================
      // DATABASE VALIDATIONS
      // =====================================

      await queryInterface.sequelize.query(
        `
        ALTER TABLE motorcycle_generations
        ADD CONSTRAINT chk_generation_years
        CHECK (
          year_from BETWEEN 1885 AND 2100
          AND (
            year_to IS NULL
            OR year_to BETWEEN year_from AND 2100
          )
        );

        ALTER TABLE motorcycle_variants
        ADD CONSTRAINT chk_variant_years
        CHECK (
          year_from BETWEEN 1885 AND 2100
          AND (
            year_to IS NULL
            OR year_to BETWEEN year_from AND 2100
          )
        );

        ALTER TABLE motorcycle_variants
        ADD CONSTRAINT chk_variant_displacement
        CHECK (
          displacement_cc IS NULL
          OR displacement_cc > 0
        );

        ALTER TABLE motorcycle_variants
        ADD CONSTRAINT chk_variant_cylinders
        CHECK (
          cylinder_count IS NULL
          OR cylinder_count BETWEEN 1 AND 16
        );

        ALTER TABLE motorcycle_variants
        ADD CONSTRAINT chk_variant_fuel
        CHECK (
          fuel_type IN (
            'GASOLINE',
            'ELECTRIC',
            'HYBRID',
            'DIESEL',
            'OTHER'
          )
        );

        ALTER TABLE motorcycle_brands
        ADD CONSTRAINT chk_brand_sort_order
        CHECK (sort_order >= 0);
        `,
        options
      );

      // =====================================
      // INDEXES
      // =====================================

      await queryInterface.addIndex(
        'motorcycle_brands',
        ['is_active', 'sort_order'],
        options
      );

      await queryInterface.addIndex(
        'motorcycle_models',
        ['brand_id', 'is_active'],
        options
      );

      await queryInterface.addIndex(
        'motorcycle_generations',
        ['model_id', 'year_from', 'year_to'],
        options
      );

      await queryInterface.addIndex(
        'motorcycle_variants',
        ['generation_id', 'is_active'],
        options
      );

      await queryInterface.addIndex(
        'motorcycle_variants',
        ['displacement_cc'],
        options
      );
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      const options = { transaction };

      await queryInterface.dropTable(
        'motorcycle_variants',
        options
      );

      await queryInterface.dropTable(
        'motorcycle_generations',
        options
      );

      await queryInterface.dropTable(
        'motorcycle_models',
        options
      );

      await queryInterface.dropTable(
        'motorcycle_segments',
        options
      );

      await queryInterface.dropTable(
        'motorcycle_brands',
        options
      );
    });
  },
};
