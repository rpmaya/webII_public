# Ejercicio T12: API con TypeScript

## Descripción

Construye una API REST de gestión de productos usando **TypeScript** con Node.js y Express. Aprenderás a tipar correctamente una aplicación backend completa.

## Contexto

Una tienda online necesita una API para gestionar su catálogo de productos. Debes implementarla usando TypeScript para garantizar la seguridad de tipos.

---

## Parte 1: Configuración del Proyecto

### 1.1 Inicializar Proyecto

```bash
mkdir t12-products-api
cd t12-products-api
npm init -y
```

### 1.2 Instalar Dependencias

```bash
# Dependencias de producción
npm install express mongoose zod

# Dependencias de desarrollo
npm install -D typescript @types/node @types/express tsx
```

### 1.3 Configurar TypeScript

**`tsconfig.json`**:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2022"],
    "types": ["node"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

### 1.4 Configurar package.json

```json
{
  "name": "t12-products-api",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "tsx watch --env-file=.env src/index.ts",
    "build": "tsc",
    "start": "node --env-file=.env dist/index.js",
    "typecheck": "tsc --noEmit"
  }
}
```

> En `ejercicios/T12` ya tienes un `package.json`, un `tsconfig.json`, un `.env.example` y los dos primeros archivos de tipos. Si trabajas ahí en lugar de crear una carpeta nueva, empieza por `npm install` y crea el `.env` con `cp .env.example .env`.

### 1.5 Variables de entorno

Ni `tsx` ni `node` leen el `.env` por su cuenta: por eso los scripts llevan `--env-file=.env`. Crea tu `.env` con estos valores (hace falta un MongoDB en marcha, como en el tema 5):

```bash
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/products-api
```

---

## Parte 2: Estructura del Proyecto

```
T12/
├── src/
│   ├── types/
│   │   ├── index.ts          # Tipos globales
│   │   ├── product.types.ts  # Tipos de producto
│   │   └── express.d.ts      # Extensión de tipos Express
│   ├── config/
│   │   └── index.ts
│   ├── models/
│   │   └── Product.ts
│   ├── controllers/
│   │   └── products.controller.ts
│   ├── routes/
│   │   └── products.routes.ts
│   ├── middleware/
│   │   ├── error.middleware.ts
│   │   └── validate.middleware.ts
│   ├── schemas/
│   │   └── product.schema.ts
│   ├── services/
│   │   └── product.service.ts
│   ├── app.ts
│   └── index.ts
├── tests/
├── tsconfig.json
├── .env.example
└── package.json
```

---

## Tarea 1: Definir Tipos e Interfaces

### `src/types/index.ts`

Define los tipos globales de la aplicación:

```typescript
// Respuesta API estándar
export interface ApiResponse<T = unknown> {
  status: 'success' | 'fail' | 'error';
  message?: string;
  data?: T;
  errors?: { field: string; message: string }[];
}

// Paginación
export interface PaginationParams {
  page: number;
  limit: number;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Error personalizado
export class AppError extends Error {
  constructor(
    public message: string,
    public statusCode: number = 500,
    public code: string = 'INTERNAL_ERROR'
  ) {
    super(message);
    this.name = 'AppError';
  }
}
```

### `src/types/product.types.ts`

Define los tipos específicos de productos:

```typescript
import { Document, Types } from 'mongoose';

// Categorías permitidas
export type ProductCategory =
  | 'electronics'
  | 'clothing'
  | 'books'
  | 'home'
  | 'sports'
  | 'other';

// Interfaz base del producto
export interface IProduct {
  name: string;
  description?: string;
  price: number;
  category: ProductCategory;
  stock: number;
  sku: string;
  active: boolean;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

// Documento de Mongoose
export interface IProductDocument extends IProduct, Document {
  _id: Types.ObjectId;
}

// DTO para crear producto
export interface CreateProductDTO {
  name: string;
  description?: string;
  price: number;
  category: ProductCategory;
  stock?: number;
  sku: string;
  tags?: string[];
}

// DTO para actualizar producto
export interface UpdateProductDTO {
  name?: string;
  description?: string;
  price?: number;
  category?: ProductCategory;
  stock?: number;
  active?: boolean;
  tags?: string[];
}

// Filtros de búsqueda
export interface ProductFilters {
  category?: ProductCategory;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  search?: string;
}
```

### `src/types/express.d.ts`

Extiende los tipos de Express:

```typescript
import { IProductDocument } from './product.types.js';

declare global {
  namespace Express {
    interface Request {
      product?: IProductDocument;
    }
  }
}

export {};
```

> **No olvides el `.js` del import.** Si falta, no verás ningún error: con `skipLibCheck`, TypeScript no revisa los `.d.ts`, y `req.product` se queda en `any` sin avisar.

---

## Tarea 2: Crear Modelo con Mongoose

### `src/models/Product.ts`

```typescript
import mongoose, { Schema, Model } from 'mongoose';
import { IProductDocument, ProductCategory } from '../types/product.types.js';

const CATEGORIES: ProductCategory[] = [
  'electronics', 'clothing', 'books', 'home', 'sports', 'other'
];

const productSchema = new Schema<IProductDocument>(
  {
    name: {
      type: String,
      required: [true, 'El nombre es requerido'],
      trim: true,
      maxlength: [100, 'El nombre no puede exceder 100 caracteres']
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'La descripción no puede exceder 1000 caracteres']
    },
    price: {
      type: Number,
      required: [true, 'El precio es requerido'],
      min: [0, 'El precio no puede ser negativo']
    },
    category: {
      type: String,
      enum: CATEGORIES,
      required: [true, 'La categoría es requerida']
    },
    stock: {
      type: Number,
      default: 0,
      min: [0, 'El stock no puede ser negativo']
    },
    sku: {
      type: String,
      required: [true, 'El SKU es requerido'],
      unique: true,
      uppercase: true
    },
    active: {
      type: Boolean,
      default: true
    },
    tags: [{
      type: String,
      lowercase: true
    }]
  },
  {
    timestamps: true,
    versionKey: false
  }
);

// Índices
productSchema.index({ name: 'text', description: 'text' });
productSchema.index({ category: 1 });
productSchema.index({ price: 1 });
// El de sku ya lo crea `unique: true`

// Métodos estáticos (tipados)
productSchema.statics.findByCategory = function(
  category: ProductCategory
): Promise<IProductDocument[]> {
  return this.find({ category, active: true });
};

// Interfaz del modelo con métodos estáticos
interface IProductModel extends Model<IProductDocument> {
  findByCategory(category: ProductCategory): Promise<IProductDocument[]>;
}

const Product = mongoose.model<IProductDocument, IProductModel>('Product', productSchema);

export default Product;
```

---

## Tarea 3: Crear Schemas de Validación con Zod

### `src/schemas/product.schema.ts`

```typescript
import { z } from 'zod';
import { ProductCategory } from '../types/product.types.js';

// `as const` conserva los literales; `satisfies` comprueba que todos son categorías válidas
const categories = [
  'electronics', 'clothing', 'books', 'home', 'sports', 'other'
] as const satisfies readonly ProductCategory[];

export const createProductSchema = z.object({
  body: z.object({
    name: z
      .string({ message: 'El nombre es requerido' })
      .min(1, 'El nombre no puede estar vacío')
      .max(100, 'El nombre no puede exceder 100 caracteres'),
    description: z
      .string()
      .max(1000, 'La descripción no puede exceder 1000 caracteres')
      .optional(),
    price: z
      .number({ message: 'El precio es requerido' })
      .positive('El precio debe ser positivo'),
    category: z.enum(categories, {
      message: `Categoría inválida. Opciones: ${categories.join(', ')}`
    }),
    stock: z.number().int().nonnegative().default(0),
    sku: z
      .string({ message: 'El SKU es requerido' })
      .min(3, 'El SKU debe tener al menos 3 caracteres')
      .max(20, 'El SKU no puede exceder 20 caracteres'),
    tags: z.array(z.string()).optional()
  })
});

export const updateProductSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(100).optional(),
    description: z.string().max(1000).optional(),
    price: z.number().positive().optional(),
    category: z.enum(categories).optional(),
    stock: z.number().int().nonnegative().optional(),
    active: z.boolean().optional(),
    tags: z.array(z.string()).optional()
  }),
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'ID inválido')
  })
});

export const updateStockSchema = z.object({
  body: z.object({
    quantity: z.number().int()   // Positiva para sumar, negativa para restar
  }),
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'ID inválido')
  })
});

export const productFiltersSchema = z.object({
  query: z.object({
    category: z.enum(categories).optional(),
    // La query llega siempre como texto: z.coerce convierte antes de validar
    minPrice: z.coerce.number().nonnegative().optional(),
    maxPrice: z.coerce.number().positive().optional(),
    inStock: z.enum(['true', 'false']).transform(v => v === 'true').optional(),
    search: z.string().min(1).optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10)
  })
});

// Tipos inferidos de los schemas
export type CreateProductInput = z.infer<typeof createProductSchema>['body'];
export type UpdateProductInput = z.infer<typeof updateProductSchema>['body'];
```

---

## Tarea 4: Crear Middleware de Validación y de Errores

### `src/middleware/validate.middleware.ts`

```typescript
import { Request, Response, NextFunction } from 'express';
import { ZodType, ZodError } from 'zod';

// Partes de la petición que un schema puede devolver ya validadas
interface RequestParts {
  body?: unknown;
  query?: unknown;
  params?: Request['params'];
}

export const validate = (schema: ZodType<RequestParts>) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params
      });

      // Se guarda lo validado: trae los valores por defecto y ya no lleva campos de más.
      // En Express 5 `req.query` es de solo lectura: el controller la lee del schema.
      if (data.body !== undefined) req.body = data.body;
      if (data.params) req.params = data.params;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const errors = error.issues.map(e => ({
          field: e.path.join('.'),
          message: e.message
        }));

        res.status(400).json({
          status: 'fail',
          code: 'VALIDATION_ERROR',
          errors
        });
        return;
      }
      next(error);
    }
  };
};
```

### `src/middleware/error.middleware.ts`

Convierte cualquier error en una respuesta JSON. Los que no esperabas se registran en el servidor y al cliente solo le llega un mensaje genérico.

```typescript
import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { AppError } from '../types/index.js';

export const notFoundHandler = (req: Request, _res: Response, next: NextFunction): void => {
  next(new AppError(`Ruta no encontrada: ${req.method} ${req.path}`, 404, 'NOT_FOUND'));
};

const toAppError = (error: unknown): AppError => {
  if (error instanceof AppError) return error;

  // Un id que no tiene forma de ObjectId
  if (error instanceof mongoose.Error.CastError) {
    return new AppError('ID inválido', 400, 'INVALID_ID');
  }
  // express.json() con un JSON mal escrito
  if (error instanceof SyntaxError && 'body' in error) {
    return new AppError('JSON mal formado', 400, 'INVALID_JSON');
  }

  console.error(error);
  return new AppError('Error interno del servidor');
};

// Express lo reconoce como manejador de errores por sus cuatro parámetros
export const errorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  const { statusCode, code, message } = toAppError(error);
  res.status(statusCode).json({
    status: statusCode < 500 ? 'fail' : 'error',
    code,
    message
  });
};
```

---

## Tarea 5: Crear Servicio de Productos

### `src/services/product.service.ts`

```typescript
import Product from '../models/Product.js';
import {
  IProductDocument,
  CreateProductDTO,
  UpdateProductDTO,
  ProductFilters
} from '../types/product.types.js';
import { AppError, PaginatedResponse } from '../types/index.js';

class ProductService {
  async findAll(
    filters: ProductFilters,
    page: number = 1,
    limit: number = 10
  ): Promise<PaginatedResponse<IProductDocument>> {
    const query: Record<string, unknown> = { active: true };

    // Aplicar filtros
    if (filters.category) {
      query.category = filters.category;
    }
    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      query.price = {};
      if (filters.minPrice !== undefined) {
        (query.price as Record<string, number>).$gte = filters.minPrice;
      }
      if (filters.maxPrice !== undefined) {
        (query.price as Record<string, number>).$lte = filters.maxPrice;
      }
    }
    if (filters.inStock) {
      query.stock = { $gt: 0 };
    }
    if (filters.search) {
      query.$text = { $search: filters.search };
    }

    const skip = (page - 1) * limit;
    const [products, total] = await Promise.all([
      Product.find(query).skip(skip).limit(limit).sort({ createdAt: -1 }),
      Product.countDocuments(query)
    ]);

    return {
      status: 'success',
      data: products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  async findById(id: string): Promise<IProductDocument> {
    const product = await Product.findById(id);
    if (!product) {
      throw new AppError('Producto no encontrado', 404, 'NOT_FOUND');
    }
    return product;
  }

  async findBySku(sku: string): Promise<IProductDocument | null> {
    return Product.findOne({ sku: sku.toUpperCase() });
  }

  async create(data: CreateProductDTO): Promise<IProductDocument> {
    // Verificar SKU único
    const existing = await this.findBySku(data.sku);
    if (existing) {
      throw new AppError('El SKU ya existe', 409, 'DUPLICATE_SKU');
    }

    return Product.create(data);
  }

  async update(id: string, data: UpdateProductDTO): Promise<IProductDocument> {
    const product = await Product.findByIdAndUpdate(
      id,
      { $set: data },
      { returnDocument: 'after', runValidators: true }
    );

    if (!product) {
      throw new AppError('Producto no encontrado', 404, 'NOT_FOUND');
    }

    return product;
  }

  async delete(id: string): Promise<void> {
    const product = await Product.findByIdAndDelete(id);
    if (!product) {
      throw new AppError('Producto no encontrado', 404, 'NOT_FOUND');
    }
  }

  async updateStock(id: string, quantity: number): Promise<IProductDocument> {
    const product = await Product.findById(id);
    if (!product) {
      throw new AppError('Producto no encontrado', 404, 'NOT_FOUND');
    }

    const newStock = product.stock + quantity;
    if (newStock < 0) {
      throw new AppError('Stock insuficiente', 400, 'INSUFFICIENT_STOCK');
    }

    product.stock = newStock;
    return product.save();
  }
}

export default new ProductService();
```

---

## Tarea 6: Crear Controller

### `src/controllers/products.controller.ts`

```typescript
import { Request, Response, NextFunction } from 'express';
import productService from '../services/product.service.js';
import { CreateProductInput, UpdateProductInput, productFiltersSchema } from '../schemas/product.schema.js';
import { ApiResponse } from '../types/index.js';
import { IProductDocument } from '../types/product.types.js';

// Tipo para request con body tipado
interface TypedRequest<T = unknown> extends Request {
  body: T;
}

export const getAll = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // La ruta ya ha validado la query; aquí se obtiene convertida y con sus tipos, sin ningún `as`
    const { page, limit, ...filters } = productFiltersSchema.parse({ query: req.query }).query;
    const result = await productService.findAll(filters, page, limit);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const getById = async (
  req: Request<{ id: string }>,
  res: Response<ApiResponse<IProductDocument>>,
  next: NextFunction
): Promise<void> => {
  try {
    const product = await productService.findById(req.params.id);
    res.json({ status: 'success', data: product });
  } catch (error) {
    next(error);
  }
};

export const create = async (
  req: TypedRequest<CreateProductInput>,
  res: Response<ApiResponse<IProductDocument>>,
  next: NextFunction
): Promise<void> => {
  try {
    const product = await productService.create(req.body);
    res.status(201).json({
      status: 'success',
      message: 'Producto creado correctamente',
      data: product
    });
  } catch (error) {
    next(error);
  }
};

export const update = async (
  req: Request<{ id: string }, unknown, UpdateProductInput>,
  res: Response<ApiResponse<IProductDocument>>,
  next: NextFunction
): Promise<void> => {
  try {
    const product = await productService.update(req.params.id, req.body);
    res.json({
      status: 'success',
      message: 'Producto actualizado',
      data: product
    });
  } catch (error) {
    next(error);
  }
};

export const remove = async (
  req: Request<{ id: string }>,
  res: Response<ApiResponse>,
  next: NextFunction
): Promise<void> => {
  try {
    await productService.delete(req.params.id);
    res.json({
      status: 'success',
      message: 'Producto eliminado'
    });
  } catch (error) {
    next(error);
  }
};

export const updateStock = async (
  req: Request<{ id: string }, unknown, { quantity: number }>,
  res: Response<ApiResponse<IProductDocument>>,
  next: NextFunction
): Promise<void> => {
  try {
    const product = await productService.updateStock(req.params.id, req.body.quantity);
    res.json({
      status: 'success',
      message: 'Stock actualizado',
      data: product
    });
  } catch (error) {
    next(error);
  }
};
```

---

## Tarea 7: Crear Rutas

### `src/routes/products.routes.ts`

```typescript
import { Router } from 'express';
import * as productsController from '../controllers/products.controller.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  createProductSchema,
  updateProductSchema,
  updateStockSchema,
  productFiltersSchema
} from '../schemas/product.schema.js';

const router = Router();

router.get('/', validate(productFiltersSchema), productsController.getAll);
router.get('/:id', productsController.getById);
router.post('/', validate(createProductSchema), productsController.create);
router.put('/:id', validate(updateProductSchema), productsController.update);
router.delete('/:id', productsController.remove);
router.patch('/:id/stock', validate(updateStockSchema), productsController.updateStock);

export default router;
```

---

## Tarea 8: Configuración y App Principal

### `src/config/index.ts`

```typescript
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  MONGODB_URI: z.string().url()
});

type Config = z.infer<typeof envSchema>;

const parseEnv = (): Config => {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    console.error('❌ Variables de entorno inválidas:');
    result.error.issues.forEach(err => {
      console.error(`  - ${err.path.join('.')}: ${err.message}`);
    });
    process.exit(1);
  }

  return result.data;
};

export const config = parseEnv();
```

### `src/app.ts`

```typescript
import express, { Application } from 'express';
import mongoose from 'mongoose';
import productsRoutes from './routes/products.routes.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';

const app: Application = express();

// Middleware
app.use(express.json());

// Health check
app.get('/health', (_req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

// Rutas
app.use('/api/products', productsRoutes);

// Manejo de errores
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
```

### `src/index.ts`

```typescript
import mongoose from 'mongoose';
import app from './app.js';
import { config } from './config/index.js';

const startServer = async (): Promise<void> => {
  try {
    await mongoose.connect(config.MONGODB_URI);
    console.log('✅ Conectado a MongoDB');

    // Express 5 avisa por el callback si el puerto está ocupado
    app.listen(config.PORT, (error?: Error) => {
      if (error) throw error;
      console.log(`
  ╔═══════════════════════════════════════════╗
  ║     Products API - TypeScript             ║
  ╠═══════════════════════════════════════════╣
  ║   Servidor:  http://localhost:${config.PORT}         ║
  ║   Entorno:   ${config.NODE_ENV.padEnd(24)}║
  ╚═══════════════════════════════════════════╝
      `);
    });
  } catch (error) {
    console.error('❌ Error iniciando servidor:', error);
    process.exit(1);
  }
};

startServer();
```

---

## Verificación

### Ejecutar en Desarrollo

```bash
npm run dev
```

### Verificar Tipos

```bash
npm run typecheck
```

### Compilar para Producción

```bash
npm run build
npm start
```

### Probar Endpoints

```bash
# Crear producto
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -d '{"name":"Laptop","price":999.99,"category":"electronics","sku":"LAP001"}'

# Listar productos
curl http://localhost:3000/api/products

# Filtrar por categoría
curl "http://localhost:3000/api/products?category=electronics&minPrice=500"
```

---

## Entregables

1. Proyecto TypeScript compilando sin errores
2. Todos los tipos e interfaces definidos
3. Validación con Zod tipada
4. CRUD completo de productos, con sus errores tratados
5. Servicio con lógica de negocio tipada

---

## Criterios de Evaluación

| Criterio | Puntos |
|----------|--------|
| tsconfig.json correctamente configurado | 1 |
| Tipos e interfaces bien definidos | 2 |
| Modelo Mongoose tipado | 2 |
| Schemas Zod con tipos inferidos | 2 |
| Controller y servicio tipados | 2 |
| Compila sin errores con strict: true | 1 |

**Total: 10 puntos**

---

## Recursos

- [Teoría T12](../../teoria/T12.md)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/)
- [Mongoose with TypeScript](https://mongoosejs.com/docs/typescript.html)
- [Zod Documentation](https://zod.dev/)
