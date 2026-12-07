import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { injectIntl } from "react-intl";
import { Typography } from "@material-ui/core";
import { Autocomplete, formatMessage } from "@openimis/fe-core";

import { MSR_ETL_MODULE_NAME } from "../constants";
import { fetchMsrEtlSourceTypes } from "../actions";
import { buildSourceTypeOptions, findSelectedOption, reconcileSourceType } from "../util/options";

function SourceTypeSelector({ intl, kind, value, onChange, readOnly }) {
  const dispatch = useDispatch();
  const fetched = useSelector((state) => state.msrEtl.fetchedMsrEtlSourceTypes);
  const error = useSelector((state) => state.msrEtl.errorMsrEtlSourceTypes);
  const sourceTypes = useSelector((state) =>
    kind === "location" ? state.msrEtl.locationSourceTypes : state.msrEtl.individualSourceTypes,
  );

  useEffect(() => {
    if (!fetched) dispatch(fetchMsrEtlSourceTypes());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isLocked = sourceTypes.length < 2;

  useEffect(() => {
    if (!fetched) return;
    const nextValue = reconcileSourceType(sourceTypes, value);
    if (nextValue !== value) onChange(nextValue);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetched, sourceTypes, value]);

  if (kind === "individual" && fetched && !error && sourceTypes.length === 0) {
    return (
      <Typography variant="body2" color="textSecondary">
        {formatMessage(intl, MSR_ETL_MODULE_NAME, "filters.noProgrammesAssigned")}
      </Typography>
    );
  }

  if (isLocked) return null;

  const options = buildSourceTypeOptions(sourceTypes);

  return (
    <Autocomplete
      module={MSR_ETL_MODULE_NAME}
      label={formatMessage(intl, MSR_ETL_MODULE_NAME, "filters.sourceType")}
      options={options}
      value={findSelectedOption(options, value)}
      onChange={(option) => onChange(option?.value ?? "")}
      onInputChange={() => {}}
      getOptionLabel={(option) => option.label}
      getOptionSelected={(option, v) => option.value === v?.value}
      readOnly={readOnly}
      required
    />
  );
}

export default injectIntl(SourceTypeSelector);
