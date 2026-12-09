import React from "react";
import { injectIntl } from "react-intl";
import { Autocomplete, ProgressOrError, useGraphqlQuery } from "@openimis/fe-core";

import { findSelectedOption } from "../util/dynamicFilters";

const FILTER_OPTIONS_QUERY = `
  query MsrEtlFilterOptions($sourceType: String!, $field: String!) {
    msrEtlFilterOptions(sourceType: $sourceType, field: $field) { value label }
  }
`;

function SourceSelectField({ common, field, value, onChange, sourceType }) {
  const { isLoading, data, error } = useGraphqlQuery(
    FILTER_OPTIONS_QUERY,
    { sourceType, field: field.name },
    { skip: !sourceType },
  );
  const options = data?.msrEtlFilterOptions || [];

  if (error) return <ProgressOrError error={error} />;

  return (
    <Autocomplete
      {...common}
      isLoading={isLoading}
      options={options}
      value={findSelectedOption(options, value)}
      onChange={(option) => onChange(option?.value ?? null)}
      onInputChange={() => {}}
      getOptionLabel={(option) => option.label}
      getOptionSelected={(option, v) => option.value === v?.value}
    />
  );
}

export default injectIntl(SourceSelectField);
