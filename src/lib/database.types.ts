export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      todo_checklist_items: {
        Row: {
          completion_mark: 'none' | 'check' | 'cross'
          created_at: string
          id: string
          is_completed: boolean
          position: number
          title: string
          todo_id: string
          updated_at: string
        }
        Insert: {
          completion_mark?: 'none' | 'check' | 'cross'
          created_at?: string
          id?: string
          is_completed?: boolean
          position?: number
          title: string
          todo_id: string
          updated_at?: string
        }
        Update: {
          completion_mark?: 'none' | 'check' | 'cross'
          created_at?: string
          id?: string
          is_completed?: boolean
          position?: number
          title?: string
          todo_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'todo_checklist_items_todo_id_fkey'
            columns: ['todo_id']
            isOneToOne: false
            referencedRelation: 'todos'
            referencedColumns: ['id']
          },
        ]
      }
      todos: {
        Row: {
          completion_mark: 'none' | 'check' | 'cross'
          created_at: string
          deadline: string | null
          github_default_branch: string | null
          github_repository_id: number | null
          github_repository_name: string | null
          github_repository_owner: string | null
          github_repository_url: string | null
          id: string
          is_completed: boolean
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          completion_mark?: 'none' | 'check' | 'cross'
          created_at?: string
          deadline?: string | null
          github_default_branch?: string | null
          github_repository_id?: number | null
          github_repository_name?: string | null
          github_repository_owner?: string | null
          github_repository_url?: string | null
          id?: string
          is_completed?: boolean
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          completion_mark?: 'none' | 'check' | 'cross'
          created_at?: string
          deadline?: string | null
          github_default_branch?: string | null
          github_repository_id?: number | null
          github_repository_name?: string | null
          github_repository_owner?: string | null
          github_repository_url?: string | null
          id?: string
          is_completed?: boolean
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      create_todo_with_checklist: {
        Args: {
          p_checklist?: Json
          p_deadline?: string | null
          p_github_default_branch?: string | null
          p_github_repository_id?: number | null
          p_github_repository_name?: string | null
          p_github_repository_owner?: string | null
          p_github_repository_url?: string | null
          p_title: string
        }
        Returns: string
      }
      import_local_todo_with_checklist: {
        Args: {
          p_checklist: Json
          p_created_at: string
          p_deadline: string | null
          p_github_default_branch: string | null
          p_github_repository_id: number | null
          p_github_repository_name: string | null
          p_github_repository_owner: string | null
          p_github_repository_url: string | null
          p_id: string
          p_is_completed: boolean
          p_title: string
          p_updated_at: string
        }
        Returns: boolean
      }
      update_todo_with_checklist: {
        Args: {
          p_checklist: Json
          p_deadline: string | null
          p_title: string
          p_todo_id: string
        }
        Returns: undefined
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
