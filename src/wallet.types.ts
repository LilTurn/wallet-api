import { Field, Int, ObjectType, ArgsType } from '@nestjs/graphql';

@ObjectType()
export class Transaction {
  @Field(() => Int) id!: number;
  @Field() amount!: string;
  @Field() createdAt!: Date;
  @Field() status!: string;
}

@ObjectType()
export class Account {
  @Field(() => Int) id!: number;
  @Field() currency!: string;
  @Field() balance!: string;
  @Field() available!: string;
  @Field(() => [Transaction]) transactions!: Transaction[];
}

@ObjectType()
export class MonthlyStat {
  @Field() month!: string;
  @Field() currency!: string;
  @Field() income!: string;
  @Field() expense!: string;
  @Field(() => Int) count!: number;
}

@ObjectType()
export class User {
  @Field() name!: string;
  @Field(() => [Account]) accounts!: Account[];
  @Field(() => [MonthlyStat]) monthlyStats!: MonthlyStat[];
}

@ArgsType()
export class Payment {
  @Field() amount!: string;
  @Field() requestId!: string;
}
