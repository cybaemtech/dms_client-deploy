import { useState, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { ChevronDown, ChevronRight, Search, X } from "lucide-react";

interface DepartmentItem {
  id: string;
  name: string;
}

interface DepartmentCategory {
  id: string;
  name: string;
  departments: DepartmentItem[];
}

interface DepartmentMultiSelectProps {
  selectedDepartments: string[];
  onChange: (departments: string[]) => void;
}

/**
 * Categorized multi-select department picker shared by ApprovalDialog and DocumentViewDialog.
 */
export default function DepartmentMultiSelect({
  selectedDepartments,
  onChange,
}: DepartmentMultiSelectProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedCategories, setExpandedCategories] = useState<string[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { data: departmentData } = useQuery<{ categories: DepartmentCategory[] }>({
    queryKey: ["/api/departments/categorized"],
  });

  const categories: DepartmentCategory[] = departmentData?.categories || [];

  useEffect(() => {
    if (categories.length > 0 && expandedCategories.length === 0) {
      setExpandedCategories(categories.map((cat) => cat.id));
    }
  }, [categories]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    if (typeof document !== "undefined") {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, []);

  const toggleCategory = (categoryId: string) => {
    setExpandedCategories((prev) =>
      prev.includes(categoryId)
        ? prev.filter((id) => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  const handleDepartmentToggle = (deptId: string) => {
    onChange(
      selectedDepartments.includes(deptId)
        ? selectedDepartments.filter((id) => id !== deptId)
        : [...selectedDepartments, deptId]
    );
  };

  const handleSelectAllCategory = (category: DepartmentCategory) => {
    const categoryDeptIds = category.departments.map((d) => d.id);
    const allSelected = categoryDeptIds.every((id) => selectedDepartments.includes(id));

    if (allSelected) {
      onChange(selectedDepartments.filter((id) => !categoryDeptIds.includes(id)));
    } else {
      onChange(Array.from(new Set([...selectedDepartments, ...categoryDeptIds])));
    }
  };

  const getDepartmentName = (deptId: string): string => {
    for (const category of categories) {
      const dept = category.departments.find((d) => d.id === deptId);
      if (dept) return dept.name;
    }
    return deptId;
  };

  const filteredCategories = !searchQuery.trim()
    ? categories
    : categories
        .map((category) => ({
          ...category,
          departments: category.departments.filter((dept) =>
            dept.name.toLowerCase().includes(searchQuery.toLowerCase())
          ),
        }))
        .filter((category) => category.departments.length > 0);

  const displayedDepartments = selectedDepartments.slice(0, 6);
  const remainingCount = selectedDepartments.length - 6;

  return (
    <div className="space-y-2">
      <div className="relative" ref={dropdownRef}>
        <Button
          type="button"
          variant="outline"
          onClick={() => setDropdownOpen(!dropdownOpen)}
          className="w-full justify-between bg-muted border-border"
          data-testid="dropdown-departments"
        >
          <span className="text-muted-foreground">
            {selectedDepartments.length > 0
              ? `${selectedDepartments.length} department(s) selected`
              : "Select departments..."}
          </span>
          <ChevronDown className={`h-4 w-4 transition-transform ${dropdownOpen ? "rotate-180" : ""}`} />
        </Button>

        {dropdownOpen && (
          <div className="absolute z-50 w-full mt-1 bg-card border border-border rounded-md shadow-lg">
            <div className="p-2 border-b border-border">
              <div className="relative">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search departments..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 bg-muted"
                  data-testid="input-search-departments"
                />
              </div>
            </div>

            <div className="max-h-[300px] overflow-y-auto">
              {filteredCategories.map((category) => {
                const isExpanded = expandedCategories.includes(category.id);
                const selectedCount = category.departments.filter((d) =>
                  selectedDepartments.includes(d.id)
                ).length;
                const allSelected = category.departments.every((d) =>
                  selectedDepartments.includes(d.id)
                );

                return (
                  <div key={category.id} className="border-b border-border last:border-b-0">
                    <div
                      className="flex items-center justify-between p-2 hover-elevate cursor-pointer"
                      onClick={() => toggleCategory(category.id)}
                      data-testid={`category-header-${category.id}`}
                    >
                      <div className="flex items-center gap-2">
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronRight className="h-4 w-4" />
                        )}
                        <span className="font-medium">{category.name}</span>
                        <span className="text-xs text-muted-foreground">
                          ({selectedCount}/{category.departments.length})
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectAllCategory(category);
                        }}
                        className="text-xs h-6"
                        data-testid={`button-select-all-${category.id}`}
                      >
                        {allSelected ? "Deselect All" : "Select All"}
                      </Button>
                    </div>

                    {isExpanded && (
                      <div className="pb-2 px-2">
                        {category.departments.map((dept) => (
                          <div
                            key={dept.id}
                            className="flex items-center gap-2 py-1.5 px-6 hover-elevate rounded cursor-pointer"
                            onClick={() => handleDepartmentToggle(dept.id)}
                            data-testid={`dept-item-${dept.id}`}
                          >
                            <Checkbox
                              checked={selectedDepartments.includes(dept.id)}
                              onCheckedChange={() => handleDepartmentToggle(dept.id)}
                              data-testid={`checkbox-dept-${dept.id}`}
                            />
                            <span className="text-sm">{dept.name}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {filteredCategories.length === 0 && (
                <div className="p-4 text-center text-muted-foreground">
                  No departments found matching "{searchQuery}"
                </div>
              )}
            </div>

            <div className="flex items-center justify-between p-2 border-t border-border bg-muted/50">
              <span className="text-sm text-muted-foreground">
                {selectedDepartments.length} selected
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onChange([])}
                className="text-xs"
                data-testid="button-clear-all"
              >
                Clear All
              </Button>
            </div>
          </div>
        )}
      </div>

      {selectedDepartments.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {displayedDepartments.map((deptId) => (
            <span
              key={deptId}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-primary/10 text-primary border border-primary/20 rounded-md"
              data-testid={`tag-dept-${deptId}`}
            >
              {getDepartmentName(deptId)}
              <button
                type="button"
                onClick={() => onChange(selectedDepartments.filter((id) => id !== deptId))}
                className="hover:text-destructive"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          {remainingCount > 0 && (
            <span className="inline-flex items-center px-2 py-1 text-xs bg-muted text-muted-foreground rounded-md">
              +{remainingCount} more
            </span>
          )}
        </div>
      )}
    </div>
  );
}
