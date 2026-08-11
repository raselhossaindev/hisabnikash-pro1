// models/Person.js
import { generateId } from '../utils/helpers.js';

export class Person {
  constructor(data) {
    this.id = data.id || generateId();
    this.name = data.name || '';
    this.phone = data.phone || '';
    this.email = data.email || '';
    this.address = data.address || '';
    this.notes = data.notes || '';
    this.color = data.color || this.getRandomColor();
    this.active = data.active !== undefined ? data.active : true;
    this.createdAt = data.createdAt || new Date().toISOString();
    this.updatedAt = new Date().toISOString();
  }
  
  getRandomColor() {
    const colors = ['green', 'orange', 'blue', 'purple', 'teal', 'pink'];
    return colors[Math.floor(Math.random() * colors.length)];
  }
  
  get initial() {
    return this.name.charAt(0).toUpperCase();
  }
  
  get displayName() {
    return this.name || 'অজ্ঞাত';
  }
  
  toJSON() {
    return {
      id: this.id,
      name: this.name,
      phone: this.phone,
      email: this.email,
      address: this.address,
      notes: this.notes,
      color: this.color,
      active: this.active,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
  
  static fromJSON(data) {
    return new Person(data);
  }
}