import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import type { Relation } from "typeorm";
import { Customer } from "../../customers/entities/customer.entity.js";

@Entity({name:'customer_addresses'})
export class Customer_addresses{
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'uuid' })
    customer_id: string;

    @Column({type:'varchar', length:150})
    recipient_name: string;

    @Column({type:'varchar', length:20})
    phone: string;

    @Column({type:'text'})
    address: string;

    @Column({type:'varchar', length:100})
    city: string;

    @Column({type:'varchar', length:10})
    postal_code: string;

    @CreateDateColumn({name:'created_at'})
    createdAt: Date;
        
    @UpdateDateColumn({name:'updated_at'})
    updatedAt: Date;

    @ManyToOne(() => Customer, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'customer_id' })
    customer: Relation<Customer>;
}