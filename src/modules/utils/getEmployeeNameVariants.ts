import { Employee } from "@/modules/constants";

export interface EmployeeNameVariant {
  firstName: string;
  lastName: string;
  /** This is the HRM-field spelling, not the email one shown to the user. */
  isHrmSpelling: boolean;
}

/**
 * Every spelling an employee's name can be matched by: the email spelling
 * (the canonical one) first, then the HRM-field spelling when it differs.
 */
export const getEmployeeNameVariants = (employee: Employee): EmployeeNameVariant[] => {
  const variants: EmployeeNameVariant[] = [
    { firstName: employee.firstName, lastName: employee.lastName, isHrmSpelling: false },
  ];

  if (employee.hrmName) {
    variants.push({ ...employee.hrmName, isHrmSpelling: true });
  }

  return variants;
};
