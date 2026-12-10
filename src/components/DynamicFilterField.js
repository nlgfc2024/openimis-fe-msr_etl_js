import React from "react";
import { injectIntl } from "react-intl";
import { Autocomplete, NumberInput, TextInput, formatMessage } from "@openimis/fe-core";

import LocationLevelsField from "./LocationLevelsField";
import FormNumberFileField from "./FormNumberFileField";
import SourceSelectField from "./SourceSelectField";
import { findSelectedOption, findSelectedOptions, translateLabel } from "../util/dynamicFilters";

const KNOWN_TYPES = ["text", "number", "boolean", "select", "multiselect", "source_select", "location", "file"];

/**
 * Renders one filter input from a filter_schema field definition:
 * {name, label, type, required?, options?, min?, max?, maxLevel?, cols?}.
 * cols: fields of this size per row (location: level pickers per row).
 * Cleared values are always null.
 */
function DynamicFilterField({ intl, module, field, value, onChange, readOnly, sourceType, itemClassName }) {
  const { type = "text", required, options = [] } = field;
  const label = translateLabel(intl, module, field.label);
  const common = { module, label, readOnly, required: !!required };

  const autocompleteProps = {
    ...common,
    placeholder: formatMessage(
      intl,
      module,
      type === "multiselect" ? "filters.multiSelectPlaceholder" : "filters.selectPlaceholder",
    ),
    onInputChange: () => {},
    getOptionLabel: (option) => option.label,
    getOptionSelected: (option, v) => option.value === v?.value,
  };

  switch (type) {
    case "location":
      return (
        <LocationLevelsField
          itemClassName={itemClassName}
          value={value}
          onChange={onChange}
          readOnly={readOnly}
          required={!!required}
          maxLevel={field.maxLevel}
          cols={field.cols}
        />
      );

    case "file":
      return (
        <FormNumberFileField
          label={label}
          value={value}
          onChange={onChange}
          readOnly={readOnly}
          required={!!required}
          sourceType={sourceType}
        />
      );

    case "number":
      return (
        <NumberInput
          {...common}
          min={field.min}
          max={field.max}
          value={value}
          onChange={(v) => onChange(v === "" || v === undefined ? null : v)}
        />
      );

    case "boolean": {
      const booleanOptions = [
        { value: true, label: formatMessage(intl, module, "filters.yes") },
        { value: false, label: formatMessage(intl, module, "filters.no") },
      ];
      return (
        <Autocomplete
          {...autocompleteProps}
          options={booleanOptions}
          value={findSelectedOption(booleanOptions, value)}
          onChange={(option) => onChange(option?.value ?? null)}
        />
      );
    }

    case "multiselect":
      return (
        <Autocomplete
          {...autocompleteProps}
          multiple
          options={options}
          value={findSelectedOptions(options, value)}
          onChange={(selected) => onChange(selected?.length ? selected.map((option) => option.value) : null)}
        />
      );

    case "source_select":
      return (
        <SourceSelectField
          common={{ ...common, placeholder: autocompleteProps.placeholder }}
          field={field}
          value={value}
          onChange={onChange}
          sourceType={sourceType}
        />
      );

    case "select":
      return (
        <Autocomplete
          {...autocompleteProps}
          options={options}
          value={findSelectedOption(options, value)}
          onChange={(option) => onChange(option?.value ?? null)}
        />
      );

    default:
      if (!KNOWN_TYPES.includes(type)) {
        console.warn(`msr_etl filter_schema: unknown type '${type}' for field '${field.name}', rendering as text`);
      }
      return <TextInput {...common} value={value} onChange={(v) => onChange(v === "" ? null : v)} />;
  }
}

export default injectIntl(DynamicFilterField);
