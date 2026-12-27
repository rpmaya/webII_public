// src/types/product.types.ts
import { Document, Types } from 'mongoose';

/**
 * Categorías de productos permitidas
 */
export type ProductCategory =
  | 'electronics'
  | 'clothing'
  | 'books'
  | 'home'
  | 'sports'
  | 'other';

/**
 * Interfaz base del producto
 */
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

/**
 * Documento de Mongoose con métodos de Document
 */
export interface IProductDocument extends IProduct, Document {
  _id: Types.ObjectId;
}

/**
 * DTO para crear un producto
 */
export interface CreateProductDTO {
  name: string;
  description?: string;
  price: number;
  category: ProductCategory;
  stock?: number;
  sku: string;
  tags?: string[];
}

/**
 * DTO para actualizar un producto
 */
export interface UpdateProductDTO {
  name?: string;
  description?: string;
  price?: number;
  category?: ProductCategory;
  stock?: number;
  active?: boolean;
  tags?: string[];
}

/**
 * Filtros para búsqueda de productos
 */
export interface ProductFilters {
  category?: ProductCategory;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  search?: string;
}
