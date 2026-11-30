import type { LabMode, Proposal, User } from './types.js';

export interface ProposalPolicy {
  canRead(user: User, proposal: Proposal): boolean;
  canEdit(user: User, proposal: Proposal): boolean;
}

const commissionCanRead = (proposal: Proposal) => Date.now() >= proposal.deadline;
const beforeDeadline = (proposal: Proposal) => Date.now() < proposal.deadline;

// VULNERABILIDADE INTENCIONAL A02 / CWE-639: confere perfil e prazo, mas não a empresa titular.
const vulnerablePolicy: ProposalPolicy = {
  canRead: (user, proposal) => {
    if (user.role === 'comissao') return commissionCanRead(proposal);
    return user.role === 'fornecedor';
  },
  canEdit: (user, proposal) => user.role === 'fornecedor' && beforeDeadline(proposal),
};

// CORREÇÃO A02: a identidade autenticada precisa pertencer à empresa titular.
const correctedPolicy: ProposalPolicy = {
  canRead: (user, proposal) => {
    if (user.role === 'comissao') return commissionCanRead(proposal);
    return user.role === 'fornecedor' && user.company === proposal.company;
  },
  canEdit: (user, proposal) => user.role === 'fornecedor' && beforeDeadline(proposal) && user.company === proposal.company,
};

export function proposalPolicy(mode: LabMode): ProposalPolicy {
  return mode === 'vulneravel' ? vulnerablePolicy : correctedPolicy;
}

// A interface lista somente o que cada perfil deveria consultar, nos dois modos.
// A02 demonstra por que ocultar o link não substitui a autorização no endpoint.
export function visibleProposals(user: User, proposals: Proposal[]): Proposal[] {
  if (user.role === 'fornecedor') return proposals.filter((proposal) => proposal.company === user.company);
  if (user.role === 'comissao') return proposals.filter((proposal) => Date.now() >= proposal.deadline);
  return [];
}
