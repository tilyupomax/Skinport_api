import { DomainError } from '../../utils/errors';

export type SerializableDomainError = {
  message: string;
  code: string;
};

export const toErrorResponse = (error: DomainError): SerializableDomainError => ({
  message: error.message,
  code: error.code
});
