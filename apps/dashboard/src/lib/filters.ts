import { useQueryState, parseAsString, parseAsInteger } from 'nuqs';

export const useSearchFilter = (key = 'q', defaultValue = '') => {
  return useQueryState(
    key,
    parseAsString.withDefault(defaultValue).withOptions({ shallow: true, history: 'replace' })
  );
};

export const useStatusFilter = (key = 'status', defaultValue = 'all') => {
  return useQueryState(
    key,
    parseAsString.withDefault(defaultValue).withOptions({ shallow: true, history: 'replace' })
  );
};

export const useTabFilter = (key = 'tab', defaultValue = 'overview') => {
  return useQueryState(
    key,
    parseAsString.withDefault(defaultValue).withOptions({ shallow: true, history: 'push' })
  );
};

export const useApplicationFilter = (key = 'applicationId', defaultValue = '') => {
  return useQueryState(
    key,
    parseAsString.withDefault(defaultValue).withOptions({ shallow: true, history: 'replace' })
  );
};

export const usePageFilter = (key = 'page', defaultValue = 1) => {
  return useQueryState(
    key,
    parseAsInteger.withDefault(defaultValue).withOptions({ shallow: true, history: 'replace' })
  );
};
