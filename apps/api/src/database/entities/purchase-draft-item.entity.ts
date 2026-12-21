import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { PurchaseDraft } from './purchase-draft.entity';

@Entity('purchase_draft_items')
export class PurchaseDraftItem {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  draftId: number;

  @ManyToOne(() => PurchaseDraft, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'draftId' })
  draft: PurchaseDraft;

  @Column()
  productId: number;

  @Column()
  productName: string;

  @Column()
  sku: string;

  @Column({ nullable: true })
  supplierId: number;

  @Column({ nullable: true })
  supplierName: string;

  @Column({ type: 'int' })
  currentQuantity: number;

  @Column({ type: 'int' })
  minQuantity: number;

  @Column({ type: 'int' })
  suggestedQty: number;
}
