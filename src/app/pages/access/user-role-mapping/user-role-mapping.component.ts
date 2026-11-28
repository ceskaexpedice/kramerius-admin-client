import { Component, OnInit } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslateModule } from '@ngx-translate/core';
import { AdminApiService } from 'src/app/services/admin-api.service';
import { Role } from 'src/app/models/roles.model';

interface AuthMapping {
  version: number;
  rules: any[];
}

interface RuleTableRow {
  kind: 'rule' | 'detail';
  index: number;
  rule: any;
}

const EMPTY_MAPPING: AuthMapping = { version: 1, rules: [] };

@Component({
  imports: [FormsModule, TranslateModule, MatButtonModule, MatCardModule, MatCheckboxModule, MatFormFieldModule, MatIconModule, MatInputModule, MatProgressBarModule, MatSelectModule, MatTableModule, MatTooltipModule],
  selector: 'app-user-role-mapping',
  templateUrl: './user-role-mapping.component.html',
  styleUrls: ['./user-role-mapping.component.scss']
})
export class UserRoleMappingComponent implements OnInit {
  readonly columns = ['name', 'enabled', 'actions'];
  state: 'loading' | 'ready' | 'error' = 'loading';
  saving = false;
  mapping: AuthMapping = { ...EMPTY_MAPPING };
  tableRows: RuleTableRow[] = [];
  expandedRuleIndex: number | null = null;
  ruleEditorText = '';
  highlightedValue = '';
  jsonError = '';
  schemaError = false;
  saved = false;
  dirty = false;
  errorMessage = '';
  showParametersHelp = false;
  ruleTabIndex = 0;
  conditionLogic: 'all' | 'any' = 'all';
  hasBothConditionGroups = false;
  krameriusRoles: Role[] = [];
  krameriusRolesLoading = true;
  keycloakRoleInput = '';
  formConditions: any[] = [];
  selectedKrameriusRoleNames: string[] = [];
  enteredKeycloakRoleNames: string[] = [];

  constructor(private api: AdminApiService) { }

  ngOnInit(): void {
    this.api.getRoles().subscribe({
      next: roles => {
        this.krameriusRoles = roles ?? [];
        this.krameriusRolesLoading = false;
        if (this.expandedRuleIndex !== null) this.loadFormData(this.mapping.rules[this.expandedRuleIndex]);
      },
      error: () => this.krameriusRolesLoading = false
    });
    this.api.getAuthMappingRules().subscribe({
      next: value => {
        try {
          const mapping = typeof value === 'string' ? JSON.parse(value) : value ?? EMPTY_MAPPING;
          if (!this.isRecord(mapping) || mapping.version !== 1 || !Array.isArray(mapping.rules)) throw new Error('Invalid mapping');
          this.mapping = mapping;
          this.state = 'ready';
          this.rebuildTableRows();
        } catch {
          this.errorMessage = 'Invalid mapping response';
          this.state = 'error';
        }
      },
      error: (error: HttpErrorResponse) => {
        if (error.status === 404) {
          this.mapping = { version: 1, rules: [] };
          this.state = 'ready';
          this.rebuildTableRows();
          return;
        }
        this.errorMessage = error.error?.message || error.message;
        this.state = 'error';
      }
    });
  }

  get canSave(): boolean {
    return !this.saving && !this.hasExpandedRuleError && this.mapping.rules.every(rule => this.isValidRule(rule));
  }

  get hasExpandedRuleError(): boolean {
    return !!this.jsonError || this.schemaError;
  }

  canToggleRule(index: number): boolean {
    return !this.saving && (!this.hasExpandedRuleError || this.expandedRuleIndex === index);
  }

  toggleRule(index: number): void {
    if (!this.canToggleRule(index)) return;
    if (this.expandedRuleIndex === index) {
      this.expandedRuleIndex = null;
      this.ruleEditorText = '';
      this.formConditions = [];
      this.hasBothConditionGroups = false;
      this.selectedKrameriusRoleNames = [];
      this.enteredKeycloakRoleNames = [];
      this.jsonError = '';
      this.schemaError = false;
    } else {
      this.expandedRuleIndex = index;
      this.ruleEditorText = JSON.stringify(this.mapping.rules[index], null, 2);
      this.ruleTabIndex = 1;
      this.loadFormData(this.mapping.rules[index]);
      this.validateRuleJson(index, false);
    }
    this.rebuildTableRows();
  }

  isDetailRow = (_index: number, row: RuleTableRow): boolean => row.kind === 'detail';
  isRuleRow = (_index: number, row: RuleTableRow): boolean => row.kind === 'rule';

  addRule(): void {
    if (this.saving || this.hasExpandedRuleError) return;
    const index = this.mapping.rules.length;
    this.mapping.rules.push({
      name: `New rule ${index + 1}`,
      enabled: true,
      when: { all: [{ attribute: '', operator: 'equals', value: '' }] },
      then: { roles: [] }
    });
    this.saved = false;
    this.dirty = true;
    this.expandedRuleIndex = index;
    this.ruleEditorText = JSON.stringify(this.mapping.rules[index], null, 2);
    this.ruleTabIndex = 1;
    this.loadFormData(this.mapping.rules[index]);
    this.validateRuleJson(index);
    this.rebuildTableRows();
  }

  removeRule(index: number): void {
    if (this.saving) return;
    this.mapping.rules.splice(index, 1);
    if (this.expandedRuleIndex === index) {
      this.expandedRuleIndex = null;
      this.ruleEditorText = '';
      this.formConditions = [];
      this.hasBothConditionGroups = false;
      this.selectedKrameriusRoleNames = [];
      this.enteredKeycloakRoleNames = [];
      this.jsonError = '';
      this.schemaError = false;
    } else if (this.expandedRuleIndex !== null && index < this.expandedRuleIndex) {
      this.expandedRuleIndex--;
    }
    this.saved = false;
    this.dirty = true;
    this.rebuildTableRows();
  }

  onRuleEnabledChange(): void {
    this.saved = false;
    this.dirty = true;
    this.errorMessage = '';
  }

  onFormRuleChange(index: number): void {
    const rule = this.mapping.rules[index];
    if (!rule) return;
    this.saved = false;
    this.dirty = true;
    this.errorMessage = '';
    this.ruleEditorText = JSON.stringify(rule, null, 2);
    this.highlightedValue = this.highlightJson(this.ruleEditorText);
    this.jsonError = '';
    this.schemaError = !this.isValidRule(rule);
  }

  setConditionLogic(index: number, group: 'all' | 'any'): void {
    if (this.conditionLogic === group) return;
    const rule = this.mapping.rules[index];
    if (!this.hasBothConditionGroups) {
      const activeConditions = rule.when[this.conditionLogic] ?? this.formConditions;
      delete rule.when[this.conditionLogic];
      rule.when[group] = activeConditions;
      this.onFormRuleChange(index);
    }
    this.conditionLogic = group;
    this.formConditions = rule.when[group] ?? [];
  }

  addCondition(index: number): void {
    const rule = this.mapping.rules[index];
    rule.when[this.conditionLogic] ??= [];
    rule.when[this.conditionLogic].push({ attribute: '', operator: 'equals', value: '' });
    this.formConditions = rule.when[this.conditionLogic];
    this.onFormRuleChange(index);
  }

  removeCondition(index: number, conditionIndex: number): void {
    const rule = this.mapping.rules[index];
    rule.when[this.conditionLogic].splice(conditionIndex, 1);
    if (rule.when[this.conditionLogic].length === 0) delete rule.when[this.conditionLogic];
    this.formConditions = rule.when[this.conditionLogic] ?? [];
    this.onFormRuleChange(index);
  }

  onKrameriusRolesChange(index: number, selectedRoles: string[]): void {
    const rule = this.mapping.rules[index];
    rule.then.roles = [...this.enteredKeycloakRoleNames, ...selectedRoles];
    this.selectedKrameriusRoleNames = selectedRoles;
    this.onFormRuleChange(index);
  }

  addKeycloakRole(index: number): void {
    const roleName = this.keycloakRoleInput.trim();
    const roles = this.mapping.rules[index].then.roles ??= [];
    if (roleName && !roles.includes(roleName) && !this.krameriusRoles.some(role => role.name === roleName)) roles.push(roleName);
    this.enteredKeycloakRoleNames = roles.filter((role: string) => !this.krameriusRoles.some(knownRole => knownRole.name === role));
    this.keycloakRoleInput = '';
    this.onFormRuleChange(index);
  }

  removeKeycloakRole(index: number, roleName: string): void {
    const rule = this.mapping.rules[index];
    rule.then.roles = (rule.then.roles ?? []).filter((role: string) => role !== roleName);
    this.enteredKeycloakRoleNames = this.enteredKeycloakRoleNames.filter(role => role !== roleName);
    this.onFormRuleChange(index);
  }

  validateRuleJson(index: number, markDirty = true): void {
    if (markDirty) {
      this.saved = false;
      this.dirty = true;
      this.errorMessage = '';
    }
    this.jsonError = '';
    this.schemaError = false;
    this.highlightedValue = this.highlightJson(this.ruleEditorText);
    try {
      const rule = JSON.parse(this.ruleEditorText);
      if (!this.isValidRule(rule)) {
        this.schemaError = true;
        return;
      }
      const existingRule = this.mapping.rules[index];
      Object.keys(existingRule).forEach(key => delete existingRule[key]);
      Object.assign(existingRule, rule);
      if (this.expandedRuleIndex === index) this.loadFormData(existingRule);
    } catch (error) {
      this.jsonError = error instanceof Error ? error.message : String(error);
    }
  }

  onJsonEditorScroll(event: Event, highlight: HTMLElement): void {
    const textarea = event.target as HTMLTextAreaElement;
    highlight.scrollTop = textarea.scrollTop;
    highlight.scrollLeft = textarea.scrollLeft;
  }

  onJsonEditorKeydown(event: KeyboardEvent, index: number): void {
    if (event.key !== 'Tab') return;
    event.preventDefault();
    const textarea = event.target as HTMLTextAreaElement;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const indentation = '  ';
    this.ruleEditorText = `${this.ruleEditorText.substring(0, start)}${indentation}${this.ruleEditorText.substring(end)}`;
    this.validateRuleJson(index);
    requestAnimationFrame(() => {
      textarea.selectionStart = start + indentation.length;
      textarea.selectionEnd = start + indentation.length;
    });
  }

  save(closeEditor = false): void {
    if (!this.canSave) return;
    this.saving = true;
    this.errorMessage = '';
    this.api.setAuthMappingRules(this.mapping).subscribe({
      next: () => {
        this.saving = false;
        this.saved = true;
        this.dirty = false;
        if (closeEditor) {
          this.expandedRuleIndex = null;
          this.ruleEditorText = '';
          this.formConditions = [];
          this.hasBothConditionGroups = false;
          this.selectedKrameriusRoleNames = [];
          this.enteredKeycloakRoleNames = [];
          this.jsonError = '';
          this.schemaError = false;
          this.rebuildTableRows();
        }
      },
      error: (error: HttpErrorResponse) => {
        this.saving = false;
        this.errorMessage = error.error?.message || error.message;
      }
    });
  }

  private rebuildTableRows(): void {
    this.tableRows = this.mapping.rules.flatMap((rule, index) => this.expandedRuleIndex === index
      ? [{ kind: 'rule' as const, index, rule }, { kind: 'detail' as const, index, rule }]
      : [{ kind: 'rule' as const, index, rule }]);
  }

  private loadFormData(rule: any): void {
    this.hasBothConditionGroups = rule.when?.all !== undefined && rule.when?.any !== undefined;
    this.conditionLogic = rule.when?.all !== undefined || rule.when?.any === undefined ? 'all' : 'any';
    this.formConditions = rule.when?.[this.conditionLogic] ?? [];
    const roles: string[] = rule.then?.roles ?? [];
    const knownRoles = new Set(this.krameriusRoles.map(role => role.name));
    this.selectedKrameriusRoleNames = roles.filter(role => knownRoles.has(role));
    this.enteredKeycloakRoleNames = roles.filter(role => !knownRoles.has(role));
  }

  private isValidRule(rule: any): boolean {
    if (!this.isRecord(rule) || typeof rule.name !== 'string' || !rule.name.trim() || typeof rule.enabled !== 'boolean' ||
        !this.isRecord(rule.when) || !this.isRecord(rule.then)) return false;
    if (rule.when.all !== undefined && !this.isConditionList(rule.when.all)) return false;
    if (rule.when.any !== undefined && !this.isConditionList(rule.when.any)) return false;
    const conditionCount = (rule.when.all?.length ?? 0) + (rule.when.any?.length ?? 0);
    if (conditionCount === 0) return false;
    if (rule.then.roles !== undefined && (!Array.isArray(rule.then.roles) || !rule.then.roles.every((role: unknown) => typeof role === 'string' && !!role.trim()))) return false;
    if (rule.then.attributes !== undefined && (!this.isRecord(rule.then.attributes) || Object.keys(rule.then.attributes).some(key => !key.trim()))) return false;
    return rule.then.roles !== undefined || rule.then.attributes !== undefined;
  }

  private isConditionList(conditions: any): boolean {
    return Array.isArray(conditions) && conditions.every(condition => this.isRecord(condition) &&
      typeof condition.attribute === 'string' && !!condition.attribute.trim() &&
      typeof condition.operator === 'string' && !!condition.operator.trim() &&
      typeof condition.value === 'string' && !!condition.value.trim());
  }

  private isRecord(value: any): boolean {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  private highlightJson(value: string): string {
    let escapedValue = this.escapeHtml(value || ' ');
    if (escapedValue.endsWith('\n')) escapedValue += ' ';
    return escapedValue.replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*("\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g, match => {
      let className = 'app-json-number';
      if (match.startsWith('"')) className = match.endsWith(':') ? 'app-json-key' : 'app-json-string';
      else if (match === 'true' || match === 'false') className = 'app-json-boolean';
      else if (match === 'null') className = 'app-json-null';
      return `<span class="${className}">${match}</span>`;
    });
  }

  private escapeHtml(value: string): string {
    return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
}
