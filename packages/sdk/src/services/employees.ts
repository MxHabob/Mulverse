import type { HttpTransport } from "../core/transport";
import type {
  Department,
  Employee,
  EmploymentStatus,
  EmploymentType,
} from "../types";

export interface CreateDepartmentParams {
  name: string;
  code: string;
  parent_department_id?: string | null;
  description?: string | null;
}

export interface UpdateDepartmentParams {
  name?: string;
  parent_department_id?: string | null;
  description?: string | null;
  status?: "active" | "disabled";
}

export interface CreateEmployeeParams {
  employee_number: string;
  first_name: string;
  last_name: string;
  job_title: string;
  work_email: string;
  work_phone?: string | null;
  user_id?: string | null;
  department_id?: string | null;
  manager_id?: string | null;
  employment_type: EmploymentType;
  hire_date: string;
}

export interface UpdateEmployeeParams {
  first_name?: string;
  last_name?: string;
  job_title?: string;
  work_email?: string;
  work_phone?: string | null;
  user_id?: string | null;
  department_id?: string | null;
  manager_id?: string | null;
  employment_type?: EmploymentType;
  employment_status?: EmploymentStatus;
  termination_date?: string | null;
}

export class EmployeesService {
  constructor(private readonly transport: HttpTransport) {}

  // ── Departments ────────────────────────────────────────────────────────────

  public async listDepartments(orgId: string): Promise<Department[]> {
    return this.transport.request<Department[]>(`/api/v1/admin/organizations/${orgId}/departments`);
  }

  public async createDepartment(orgId: string, params: CreateDepartmentParams): Promise<Department> {
    return this.transport.request<Department>(`/api/v1/admin/organizations/${orgId}/departments`, {
      method: "POST",
      body: params,
    });
  }

  public async updateDepartment(
    orgId: string,
    departmentId: string,
    params: UpdateDepartmentParams
  ): Promise<Department> {
    return this.transport.request<Department>(
      `/api/v1/admin/organizations/${orgId}/departments/${departmentId}`,
      {
        method: "PUT",
        body: params,
      }
    );
  }

  // ── Employees ──────────────────────────────────────────────────────────────

  public async listEmployees(orgId: string): Promise<Employee[]> {
    return this.transport.request<Employee[]>(`/api/v1/admin/organizations/${orgId}/employees`);
  }

  public async getEmployee(orgId: string, employeeId: string): Promise<Employee> {
    return this.transport.request<Employee>(`/api/v1/admin/organizations/${orgId}/employees/${employeeId}`);
  }

  public async createEmployee(orgId: string, params: CreateEmployeeParams): Promise<Employee> {
    return this.transport.request<Employee>(`/api/v1/admin/organizations/${orgId}/employees`, {
      method: "POST",
      body: params,
    });
  }

  public async updateEmployee(
    orgId: string,
    employeeId: string,
    params: UpdateEmployeeParams
  ): Promise<Employee> {
    return this.transport.request<Employee>(
      `/api/v1/admin/organizations/${orgId}/employees/${employeeId}`,
      {
        method: "PUT",
        body: params,
      }
    );
  }
}
