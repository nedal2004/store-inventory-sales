import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Customer } from './customer.entity';
import { User } from './user.entity';

@Entity('invoices')
export class Invoice {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  invoiceNumber: string;

  @Column({ nullable: true })
  customerId: number;

  @ManyToOne(() => Customer, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'customerId' })
  customer: Customer;

  @Column()
  userId: number;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ default: 'COMPLETED' })
  status: string;

  @Column({ type: 'float' })
  subtotal: number;

  @Column({ type: 'float', default: 0 })
  discountPercent: number;

  @Column({ type: 'float', default: 0 })
  discountAmount: number;

  @Column({ type: 'float', default: 0 })
  taxRate: number;

  @Column({ type: 'float', default: 0 })
  taxAmount: number;

  @Column({ type: 'float' })
  total: number;

  @Column({ default: 'USD' })
  currency: string;

  @Column({ default: 'ILS' })
  secondCurrency: string;

  @Column({ type: 'float', nullable: true })
  exchangeRate: number;

  @Column({ nullable: true })
  exchangeRateFetchedAt: Date;

  @Column({ default: false })
  exchangeRateStale: boolean;

  @Column({ default: 'CASH' })
  paymentMethod: string;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @Column({ nullable: true })
  cancelledAt: Date;

  @Column({ nullable: true })
  cancelledBy: number;

  @CreateDateColumn()
  createdAt: Date;
}
