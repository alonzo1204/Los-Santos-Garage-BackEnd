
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

      const foreignKey = (
        table,
        nullable = false,
        onDelete = 'RESTRICT'
      ) => ({
        type: Sequelize.UUID,
        allowNull: nullable,
        references: {
          model: table,
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete,
      });

      // =====================================
      // 1. PRODUCT BRANDS
      // =====================================

      await queryInterface.createTable(
        'product_brands',
        {
          id: id(),

          name: {
            type: Sequelize.STRING(150),
            allowNull: false,
          },

          slug: {
            type: Sequelize.STRING(180),
            allowNull: false,
            unique: true,
          },

          country_code: {
            type: Sequelize.STRING(2),
            allowNull: true,
          },

          logo_url: Sequelize.TEXT,
          website_url: Sequelize.TEXT,
          description: Sequelize.TEXT,

          is_active: active(),

          ...timestamps(),
        },
        options
      );

      // =====================================
      // 2. CATEGORIES
      // =====================================

      await queryInterface.createTable(
        'categories',
        {
          id: id(),

          parent_id: foreignKey(
            'categories',
            true
          ),

          name: {
            type: Sequelize.STRING(150),
            allowNull: false,
          },

          slug: {
            type: Sequelize.STRING(180),
            allowNull: false,
            unique: true,
          },

          description: Sequelize.TEXT,
          image_url: Sequelize.TEXT,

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
      // 3. PRODUCTS
      // =====================================

      await queryInterface.createTable(
        'products',
        {
          id: id(),

          brand_id: foreignKey(
            'product_brands',
            true
          ),

          category_id: foreignKey('categories'),

          sku: {
            type: Sequelize.STRING(100),
            allowNull: false,
            unique: true,
          },

          name: {
            type: Sequelize.STRING(200),
            allowNull: false,
          },

          slug: {
            type: Sequelize.STRING(250),
            allowNull: false,
            unique: true,
          },

          product_type: {
            type: Sequelize.STRING(30),
            allowNull: false,
            defaultValue: 'PART',
          },

          compatibility_type: {
            type: Sequelize.STRING(30),
            allowNull: false,
            defaultValue: 'UNVERIFIED',
          },

          condition: {
            type: Sequelize.STRING(30),
            allowNull: false,
            defaultValue: 'NEW',
          },

          unit_of_measure: {
            type: Sequelize.STRING(20),
            allowNull: false,
            defaultValue: 'UNIT',
          },

          description: Sequelize.TEXT,

          internal_notes: Sequelize.TEXT,

          weight_grams: {
            type: Sequelize.DECIMAL(12, 3),
            allowNull: true,
          },

          length_mm: Sequelize.DECIMAL(12, 3),
          width_mm: Sequelize.DECIMAL(12, 3),
          height_mm: Sequelize.DECIMAL(12, 3),

          is_active: active(),

          ...timestamps(),
        },
        options
      );

      // =====================================
      // 4. PRODUCT IDENTIFIERS
      // =====================================

      await queryInterface.createTable(
        'product_identifiers',
        {
          id: id(),

          product_id: foreignKey(
            'products',
            false,
            'CASCADE'
          ),

          identifier_type: {
            type: Sequelize.STRING(30),
            allowNull: false,
          },

          value: {
            type: Sequelize.STRING(150),
            allowNull: false,
          },

          normalized_value: {
            type: Sequelize.STRING(150),
            allowNull: false,
          },

          manufacturer: Sequelize.STRING(150),

          is_primary: {
            type: Sequelize.BOOLEAN,
            allowNull: false,
            defaultValue: false,
          },

          ...timestamps(),
        },
        options
      );

      await queryInterface.addConstraint(
        'product_identifiers',
        {
          fields: [
            'product_id',
            'identifier_type',
            'normalized_value',
          ],
          type: 'unique',
          name: 'uq_product_identifier',
          transaction,
        }
      );

      // =====================================
      // 5. PRODUCT LISTINGS
      // =====================================

      await queryInterface.createTable(
        'product_listings',
        {
          id: id(),

          product_id: {
            ...foreignKey('products'),
            unique: true,
          },

          title: {
            type: Sequelize.STRING(250),
            allowNull: false,
          },

          short_description: Sequelize.TEXT,
          description: Sequelize.TEXT,

          currency: {
            type: Sequelize.STRING(3),
            allowNull: false,
            defaultValue: 'PEN',
          },

          regular_price: {
            type: Sequelize.DECIMAL(12, 2),
            allowNull: true,
          },

          sale_price: {
            type: Sequelize.DECIMAL(12, 2),
            allowNull: true,
          },

          price_on_request: {
            type: Sequelize.BOOLEAN,
            allowNull: false,
            defaultValue: false,
          },

          availability: {
            type: Sequelize.STRING(30),
            allowNull: false,
            defaultValue: 'ON_REQUEST',
          },

          status: {
            type: Sequelize.STRING(30),
            allowNull: false,
            defaultValue: 'DRAFT',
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

          seo_title: Sequelize.STRING(200),
          seo_description: Sequelize.STRING(320),

          published_at: {
            type: Sequelize.DATE,
            allowNull: true,
          },

          ...timestamps(),
        },
        options
      );

      // =====================================
      // 6. PRODUCT IMAGES
      // =====================================

      await queryInterface.createTable(
        'product_images',
        {
          id: id(),

          product_id: foreignKey(
            'products',
            false,
            'CASCADE'
          ),

          url: {
            type: Sequelize.TEXT,
            allowNull: false,
          },

          storage_path: Sequelize.TEXT,
          alt_text: Sequelize.STRING(250),

          is_primary: {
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
      // 7. PRODUCT COMPATIBILITIES
      // =====================================

      await queryInterface.createTable(
        'product_compatibilities',
        {
          id: id(),

          product_id: foreignKey(
            'products',
            false,
            'CASCADE'
          ),

          variant_id: foreignKey(
            'motorcycle_variants'
          ),

          year_from: {
            type: Sequelize.SMALLINT,
            allowNull: false,
          },

          year_to: {
            type: Sequelize.SMALLINT,
            allowNull: true,
          },

          fitment_type: {
            type: Sequelize.STRING(30),
            allowNull: false,
            defaultValue: 'DIRECT',
          },

          verification_status: {
            type: Sequelize.STRING(30),
            allowNull: false,
            defaultValue: 'PENDING',
          },

          source_reference: Sequelize.TEXT,
          notes: Sequelize.TEXT,

          verified_at: Sequelize.DATE,

          is_active: active(),

          ...timestamps(),
        },
        options
      );

      // =====================================
      // 8. PRODUCT ATTRIBUTES
      // =====================================

      await queryInterface.createTable(
        'product_attributes',
        {
          id: id(),

          product_id: foreignKey(
            'products',
            false,
            'CASCADE'
          ),

          attribute_key: {
            type: Sequelize.STRING(100),
            allowNull: false,
          },

          label: {
            type: Sequelize.STRING(150),
            allowNull: false,
          },

          value: {
            type: Sequelize.JSONB,
            allowNull: false,
          },

          unit: Sequelize.STRING(30),

          sort_order: {
            type: Sequelize.INTEGER,
            allowNull: false,
            defaultValue: 0,
          },

          is_public: {
            type: Sequelize.BOOLEAN,
            allowNull: false,
            defaultValue: true,
          },

          ...timestamps(),
        },
        options
      );

      await queryInterface.addConstraint(
        'product_attributes',
        {
          fields: ['product_id', 'attribute_key'],
          type: 'unique',
          name: 'uq_product_attribute_key',
          transaction,
        }
      );

      // =====================================
      // DATABASE CONSTRAINTS
      // =====================================

      await queryInterface.sequelize.query(
        `
        ALTER TABLE categories
        ADD CONSTRAINT chk_category_parent
        CHECK (parent_id IS NULL OR parent_id <> id);

        ALTER TABLE categories
        ADD CONSTRAINT chk_category_sort_order
        CHECK (sort_order >= 0);

        ALTER TABLE products
        ADD CONSTRAINT chk_product_type
        CHECK (
          product_type IN (
            'PART',
            'CONSUMABLE',
            'ACCESSORY',
            'TOOL'
          )
        );

        ALTER TABLE products
        ADD CONSTRAINT chk_product_compatibility_type
        CHECK (
          compatibility_type IN (
            'UNIVERSAL',
            'SPECIFIC',
            'UNVERIFIED'
          )
        );

        ALTER TABLE products
        ADD CONSTRAINT chk_product_condition
        CHECK (
          condition IN (
            'NEW',
            'USED',
            'REFURBISHED'
          )
        );

        ALTER TABLE products
        ADD CONSTRAINT chk_product_unit
        CHECK (
          unit_of_measure IN (
            'UNIT',
            'PAIR',
            'SET',
            'KIT',
            'LITER',
            'METER',
            'KILOGRAM'
          )
        );

        ALTER TABLE products
        ADD CONSTRAINT chk_product_dimensions
        CHECK (
          (weight_grams IS NULL OR weight_grams > 0)
          AND (length_mm IS NULL OR length_mm > 0)
          AND (width_mm IS NULL OR width_mm > 0)
          AND (height_mm IS NULL OR height_mm > 0)
        );

        ALTER TABLE product_identifiers
        ADD CONSTRAINT chk_identifier_type
        CHECK (
          identifier_type IN (
            'OEM',
            'MPN',
            'EAN',
            'UPC',
            'BARCODE',
            'ALTERNATIVE'
          )
        );

        ALTER TABLE product_listings
        ADD CONSTRAINT chk_listing_currency
        CHECK (currency IN ('PEN', 'USD'));

        ALTER TABLE product_listings
        ADD CONSTRAINT chk_listing_prices
        CHECK (
          (regular_price IS NULL OR regular_price > 0)
          AND (
            sale_price IS NULL
            OR (
              regular_price IS NOT NULL
              AND sale_price > 0
              AND sale_price < regular_price
            )
          )
        );

        ALTER TABLE product_listings
        ADD CONSTRAINT chk_listing_price_on_request
        CHECK (
          NOT price_on_request
          OR (
            regular_price IS NULL
            AND sale_price IS NULL
          )
        );

        ALTER TABLE product_listings
        ADD CONSTRAINT chk_listing_status
        CHECK (
          status IN (
            'DRAFT',
            'PUBLISHED',
            'ARCHIVED'
          )
        );

        ALTER TABLE product_listings
        ADD CONSTRAINT chk_listing_publish
        CHECK (
          status <> 'PUBLISHED'
          OR (
            published_at IS NOT NULL
            AND (
              price_on_request = true
              OR regular_price IS NOT NULL
            )
          )
        );

        ALTER TABLE product_listings
        ADD CONSTRAINT chk_listing_availability
        CHECK (
          availability IN (
            'IN_STOCK',
            'LOW_STOCK',
            'OUT_OF_STOCK',
            'ON_REQUEST',
            'PREORDER'
          )
        );

        ALTER TABLE product_listings
        ADD CONSTRAINT chk_listing_sort_order
        CHECK (sort_order >= 0);

        ALTER TABLE product_images
        ADD CONSTRAINT chk_image_sort_order
        CHECK (sort_order >= 0);

        ALTER TABLE product_compatibilities
        ADD CONSTRAINT chk_compatibility_years
        CHECK (
          year_from BETWEEN 1885 AND 2100
          AND (
            year_to IS NULL
            OR year_to BETWEEN year_from AND 2100
          )
        );

        ALTER TABLE product_compatibilities
        ADD CONSTRAINT chk_fitment_type
        CHECK (
          fitment_type IN (
            'DIRECT',
            'REQUIRES_MODIFICATION'
          )
        );

        ALTER TABLE product_compatibilities
        ADD CONSTRAINT chk_verification_status
        CHECK (
          verification_status IN (
            'PENDING',
            'VERIFIED',
            'REJECTED'
          )
        );

        ALTER TABLE product_compatibilities
        ADD CONSTRAINT chk_compatibility_verified
        CHECK (
          verification_status <> 'VERIFIED'
          OR verified_at IS NOT NULL
        );

        ALTER TABLE product_attributes
        ADD CONSTRAINT chk_attribute_sort_order
        CHECK (sort_order >= 0);
        `,
        options
      );

      // =====================================
      // PARTIAL AND EXPRESSION INDEXES
      // =====================================

      await queryInterface.sequelize.query(
        `
        CREATE UNIQUE INDEX uq_products_sku_ci
        ON products (UPPER(sku));

        CREATE UNIQUE INDEX uq_product_primary_image
        ON product_images (product_id)
        WHERE is_primary = true
          AND is_active = true;

        CREATE UNIQUE INDEX uq_product_primary_identifier
        ON product_identifiers (
          product_id,
          identifier_type
        )
        WHERE is_primary = true;

        CREATE UNIQUE INDEX uq_product_fitment
        ON product_compatibilities (
          product_id,
          variant_id,
          year_from,
          COALESCE(year_to, 9999)
        );
        `,
        options
      );

      // =====================================
      // SEARCH INDEXES
      // =====================================

      await queryInterface.addIndex(
        'categories',
        ['parent_id', 'is_active'],
        options
      );

      await queryInterface.addIndex(
        'products',
        ['brand_id', 'is_active'],
        options
      );

      await queryInterface.addIndex(
        'products',
        ['category_id', 'is_active'],
        options
      );

      await queryInterface.addIndex(
        'product_identifiers',
        ['normalized_value'],
        options
      );

      await queryInterface.addIndex(
        'product_listings',
        ['status', 'is_featured', 'sort_order'],
        options
      );

      await queryInterface.addIndex(
        'product_images',
        ['product_id', 'sort_order'],
        options
      );

      await queryInterface.addIndex(
        'product_compatibilities',
        [
          'variant_id',
          'verification_status',
          'is_active',
        ],
        options
      );

      await queryInterface.addIndex(
        'product_attributes',
        ['product_id', 'sort_order'],
        options
      );
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {

      const options = { transaction };

      const tables = [
        'product_attributes',
        'product_compatibilities',
        'product_images',
        'product_listings',
        'product_identifiers',
        'products',
        'categories',
        'product_brands',
      ];

      for (const table of tables) {
        await queryInterface.dropTable(
          table,
          options
        );
      }
    });
  },
};
