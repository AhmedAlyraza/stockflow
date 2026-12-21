import swaggerJsdoc from "swagger-jsdoc";

const options = {
  definition: {
    openapi: "3.0.3",

    info: {
      title: "StockFlow API",
      version: "1.0.0",
      description: `
StockFlow is a multi-tenant inventory and order management SaaS API.

## Authentication

Protected endpoints require a valid JWT access token.

Use the Authorize button and provide:

Bearer YOUR_ACCESS_TOKEN

## Organization Context

Organization-protected endpoints require the active organization ID
in the X-Organization-Id header.

The backend validates organization membership and permissions.
Never rely on a client-provided organization ID without server-side validation.
      `,
      contact: {
        name: "StockFlow API Support",
      },
    },

    servers: [
      {
        url: "http://localhost:5000",
        description: "Local development server",
      },
      {
        url: "https://your-production-api-domain.com",
        description: "Production server - update before deployment",
      },
    ],

    tags: [
      {
        name: "Authentication",
        description: "User authentication and sessions",
      },
      {
        name: "Organizations",
        description: "Organization and membership management",
      },
      { name: "Products", description: "Product and category management" },
      { name: "Warehouses", description: "Warehouse management" },
      { name: "Inventory", description: "Stock and inventory operations" },
      { name: "Suppliers", description: "Supplier management" },
      { name: "Customers", description: "Customer management" },
      { name: "Purchases", description: "Purchase orders and receiving" },
      { name: "Sales Orders", description: "Sales orders and fulfillment" },
      { name: "Stock Transfers", description: "Warehouse stock transfers" },
      { name: "Returns", description: "Sales returns and refunds" },
      { name: "Dashboard", description: "Dashboard analytics" },
      { name: "Reports", description: "Business reports" },
    ],

    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Enter your JWT access token.",
        },
      },

      parameters: {
        OrganizationId: {
          in: "header",
          name: "X-Organization-Id",
          required: true,
          description: "Active organization ID.",
          schema: {
            type: "string",
            example: "65f123456789abcdef123456",
          },
        },
      },

      schemas: {
        ApiSuccess: {
          type: "object",
          properties: {
            success: {
              type: "boolean",
              example: true,
            },
            message: {
              type: "string",
              example: "Request completed successfully",
            },
            data: {
              type: "object",
              nullable: true,
            },
          },
        },

        ApiError: {
          type: "object",
          properties: {
            success: {
              type: "boolean",
              example: false,
            },
            message: {
              type: "string",
              example: "Something went wrong",
            },
            errors: {
              type: "array",
              items: {
                type: "object",
              },
            },
          },
        },

        Pagination: {
          type: "object",
          properties: {
            page: {
              type: "integer",
              example: 1,
            },
            limit: {
              type: "integer",
              example: 20,
            },
            total: {
              type: "integer",
              example: 100,
            },
            totalPages: {
              type: "integer",
              example: 5,
            },
          },
        },

        DateRangeQuery: {
          type: "object",
          properties: {
            from: {
              type: "string",
              format: "date",
              example: "2026-01-01",
            },
            to: {
              type: "string",
              format: "date",
              example: "2026-01-31",
            },
            page: {
              type: "integer",
              minimum: 1,
              default: 1,
            },
            limit: {
              type: "integer",
              minimum: 1,
              maximum: 100,
              default: 20,
            },
          },
        },
      },

      responses: {
        Unauthorized: {
          description: "Authentication required or access token invalid.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ApiError",
              },
            },
          },
        },

        Forbidden: {
          description: "You do not have permission to perform this action.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ApiError",
              },
            },
          },
        },

        ValidationError: {
          description: "Request validation failed.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ApiError",
              },
            },
          },
        },
      },
    },
    paths: {
      "/api/v1/dashboard/overview": {
        get: {
          tags: ["Dashboard"],
          summary: "Get dashboard overview",
          description:
            "Returns organization dashboard analytics including sales, purchases, inventory, returns and sales trends.",
          security: [{ bearerAuth: [] }],
          parameters: [
            {
              $ref: "#/components/parameters/OrganizationId",
            },
            {
              in: "query",
              name: "from",
              schema: {
                type: "string",
                format: "date",
              },
              description: "Start date (inclusive).",
              example: "2026-01-01",
            },
            {
              in: "query",
              name: "to",
              schema: {
                type: "string",
                format: "date",
              },
              description: "End date (inclusive).",
              example: "2026-01-31",
            },
          ],
          responses: {
            200: {
              description: "Dashboard overview retrieved successfully.",
              content: {
                "application/json": {
                  schema: {
                    $ref: "#/components/schemas/ApiSuccess",
                  },
                },
              },
            },
            401: {
              $ref: "#/components/responses/Unauthorized",
            },
            403: {
              $ref: "#/components/responses/Forbidden",
            },
            422: {
              $ref: "#/components/responses/ValidationError",
            },
          },
        },
      },

      "/api/v1/reports/sales": {
        get: {
          tags: ["Reports"],
          summary: "Get sales report",
          description:
            "Returns sales report data for the selected date range, including fulfilled sales and product summaries.",
          security: [{ bearerAuth: [] }],
          parameters: [
            { $ref: "#/components/parameters/OrganizationId" },
            {
              in: "query",
              name: "from",
              schema: { type: "string", format: "date" },
              example: "2026-01-01",
            },
            {
              in: "query",
              name: "to",
              schema: { type: "string", format: "date" },
              example: "2026-01-31",
            },
            {
              in: "query",
              name: "page",
              schema: { type: "integer", minimum: 1, default: 1 },
            },
            {
              in: "query",
              name: "limit",
              schema: {
                type: "integer",
                minimum: 1,
                maximum: 100,
                default: 20,
              },
            },
          ],
          responses: {
            200: { description: "Sales report retrieved successfully." },
            401: { $ref: "#/components/responses/Unauthorized" },
            403: { $ref: "#/components/responses/Forbidden" },
            422: { $ref: "#/components/responses/ValidationError" },
          },
        },
      },

      "/api/v1/reports/purchases": {
        get: {
          tags: ["Reports"],
          summary: "Get purchase report",
          description:
            "Returns purchase spending and supplier summaries for the selected date range.",
          security: [{ bearerAuth: [] }],
          parameters: [
            { $ref: "#/components/parameters/OrganizationId" },
            {
              in: "query",
              name: "from",
              schema: { type: "string", format: "date" },
            },
            {
              in: "query",
              name: "to",
              schema: { type: "string", format: "date" },
            },
            {
              in: "query",
              name: "page",
              schema: { type: "integer", minimum: 1, default: 1 },
            },
            {
              in: "query",
              name: "limit",
              schema: {
                type: "integer",
                minimum: 1,
                maximum: 100,
                default: 20,
              },
            },
          ],
          responses: {
            200: { description: "Purchase report retrieved successfully." },
            401: { $ref: "#/components/responses/Unauthorized" },
            403: { $ref: "#/components/responses/Forbidden" },
            422: { $ref: "#/components/responses/ValidationError" },
          },
        },
      },

      "/api/v1/reports/inventory": {
        get: {
          tags: ["Reports"],
          summary: "Get inventory report",
          description:
            "Returns inventory quantities, available stock, inventory valuation and low-stock information.",
          security: [{ bearerAuth: [] }],
          parameters: [
            { $ref: "#/components/parameters/OrganizationId" },
            {
              in: "query",
              name: "warehouseId",
              schema: { type: "string" },
              description: "Optional warehouse filter.",
            },
            {
              in: "query",
              name: "lowStock",
              schema: { type: "boolean" },
              description:
                "Filter products that are at or below reorder level.",
            },
            {
              in: "query",
              name: "page",
              schema: { type: "integer", minimum: 1, default: 1 },
            },
            {
              in: "query",
              name: "limit",
              schema: {
                type: "integer",
                minimum: 1,
                maximum: 100,
                default: 20,
              },
            },
          ],
          responses: {
            200: { description: "Inventory report retrieved successfully." },
            401: { $ref: "#/components/responses/Unauthorized" },
            403: { $ref: "#/components/responses/Forbidden" },
            422: { $ref: "#/components/responses/ValidationError" },
          },
        },
      },

      "/api/v1/reports/stock-movements": {
        get: {
          tags: ["Reports"],
          summary: "Get stock movement report",
          description:
            "Returns stock movement history with optional warehouse, product and movement type filters.",
          security: [{ bearerAuth: [] }],
          parameters: [
            { $ref: "#/components/parameters/OrganizationId" },
            {
              in: "query",
              name: "warehouseId",
              schema: { type: "string" },
            },
            {
              in: "query",
              name: "productId",
              schema: { type: "string" },
            },
            {
              in: "query",
              name: "type",
              schema: { type: "string" },
              description: "Movement type accepted by the API validator.",
            },
            {
              in: "query",
              name: "from",
              schema: { type: "string", format: "date" },
            },
            {
              in: "query",
              name: "to",
              schema: { type: "string", format: "date" },
            },
            {
              in: "query",
              name: "page",
              schema: { type: "integer", minimum: 1, default: 1 },
            },
            {
              in: "query",
              name: "limit",
              schema: {
                type: "integer",
                minimum: 1,
                maximum: 100,
                default: 20,
              },
            },
          ],
          responses: {
            200: {
              description: "Stock movement report retrieved successfully.",
            },
            401: { $ref: "#/components/responses/Unauthorized" },
            403: { $ref: "#/components/responses/Forbidden" },
            422: { $ref: "#/components/responses/ValidationError" },
          },
        },
      },

      "/api/v1/reports/returns": {
        get: {
          tags: ["Reports"],
          summary: "Get returns report",
          description:
            "Returns refund summaries, return methods and returned product information for the selected date range.",
          security: [{ bearerAuth: [] }],
          parameters: [
            { $ref: "#/components/parameters/OrganizationId" },
            {
              in: "query",
              name: "from",
              schema: { type: "string", format: "date" },
            },
            {
              in: "query",
              name: "to",
              schema: { type: "string", format: "date" },
            },
            {
              in: "query",
              name: "page",
              schema: { type: "integer", minimum: 1, default: 1 },
            },
            {
              in: "query",
              name: "limit",
              schema: {
                type: "integer",
                minimum: 1,
                maximum: 100,
                default: 20,
              },
            },
          ],
          responses: {
            200: { description: "Returns report retrieved successfully." },
            401: { $ref: "#/components/responses/Unauthorized" },
            403: { $ref: "#/components/responses/Forbidden" },
            422: { $ref: "#/components/responses/ValidationError" },
          },
        },
      },
    },
  },

  // API documentation is maintained in this configuration file.
  apis: [],
};

const swaggerSpec = swaggerJsdoc(options);

export default swaggerSpec;
