import { Employee } from "@/modules/constants";
import { normalizeString } from "./normalizeString";

const fullName = (employee: Employee) =>
  normalizeString(`${employee.firstName}${employee.lastName}`);

/**
 * Everyone in the roster with exactly the same first and last name as the
 * given employee (including that employee) - e.g. the two different "Pavel
 * Mikhailau". A file or CV name can't tell such people apart.
 */
export const getNamesakes = (employee: Employee, employeesList: Employee[]): Employee[] =>
  employeesList.filter((other) => fullName(other) === fullName(employee));
