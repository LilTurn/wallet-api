import { Kind } from 'graphql';
import { Args, Info, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import type { GraphQLResolveInfo, SelectionSetNode } from 'graphql';
import { WalletService } from './wallet.service.js';
import { Payment, Transaction, User } from './wallet.types.js';

function needsHistory(info: GraphQLResolveInfo) {
  const visited = new Set<string>();
  function walk(set?: SelectionSetNode): boolean {
    return (
      set?.selections.some((node) => {
        if (node.kind === Kind.FRAGMENT_SPREAD) {
          const key = node.name.value;
          if (visited.has(key)) return false;
          visited.add(key);
          return walk(info.fragments[key]?.selectionSet);
        }
        return (
          (node.kind === Kind.FIELD && node.name.value === 'transactions') ||
          walk(node.selectionSet)
        );
      }) ?? false
    );
  }
  return info.fieldNodes.some((field) => walk(field.selectionSet));
}

@Resolver()
export class AppResolver {
  constructor(private readonly wallet: WalletService) {}

  @Query(() => User, { nullable: true })
  user(@Args('name') name: string, @Info() info: GraphQLResolveInfo) {
    return this.wallet.user(name, needsHistory(info));
  }

  @Mutation(() => Transaction)
  deposit(
    @Args('accountId', { type: () => Int }) id: number,
    @Args() payment: Payment,
  ) {
    return this.wallet.post(null, id, payment);
  }

  @Mutation(() => Transaction)
  withdraw(
    @Args('accountId', { type: () => Int }) id: number,
    @Args() payment: Payment,
  ) {
    return this.wallet.post(id, null, payment);
  }

  @Mutation(() => Transaction)
  transfer(
    @Args('fromId', { type: () => Int }) from: number,
    @Args('toId', { type: () => Int }) to: number,
    @Args() payment: Payment,
  ) {
    return this.wallet.post(from, to, payment);
  }
}
