"use client"

import { useState, useRef } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { 
  Upload, 
  FileText, 
  Image as ImageIcon, 
  X, 
  Plus,
  Save,
  Trash2,
  Eye
} from "lucide-react"

interface MenuUploadProps {
  clubId: string
}

interface MenuItem {
  id: string
  name: string
  description: string
  price: number
  category: string
  imageUrl?: string
  isAvailable: boolean
}

interface MenuCategory {
  id: string
  name: string
  items: MenuItem[]
}

export function MenuUpload({ clubId }: MenuUploadProps) {
  const [menuCategories, setMenuCategories] = useState<MenuCategory[]>([
    {
      id: "1",
      name: "Drinks",
      items: []
    },
    {
      id: "2", 
      name: "Food",
      items: []
    }
  ])
  const [newCategory, setNewCategory] = useState("")
  const [newItem, setNewItem] = useState({
    name: "",
    description: "",
    price: "",
    category: "",
    imageUrl: ""
  })
  const [showAddItem, setShowAddItem] = useState(false)
  const [menuPdf, setMenuPdf] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const pdfInputRef = useRef<HTMLInputElement>(null)

  const handleAddCategory = () => {
    if (newCategory.trim()) {
      const category: MenuCategory = {
        id: Date.now().toString(),
        name: newCategory,
        items: []
      }
      setMenuCategories([...menuCategories, category])
      setNewCategory("")
    }
  }

  const handleAddItem = () => {
    if (newItem.name && newItem.price && newItem.category) {
      const item: MenuItem = {
        id: Date.now().toString(),
        name: newItem.name,
        description: newItem.description,
        price: parseFloat(newItem.price),
        category: newItem.category,
        imageUrl: newItem.imageUrl,
        isAvailable: true
      }

      setMenuCategories(categories =>
        categories.map(cat =>
          cat.id === newItem.category
            ? { ...cat, items: [...cat.items, item] }
            : cat
        )
      )

      setNewItem({
        name: "",
        description: "",
        price: "",
        category: "",
        imageUrl: ""
      })
      setShowAddItem(false)
    }
  }

  const handleRemoveItem = (categoryId: string, itemId: string) => {
    setMenuCategories(categories =>
      categories.map(cat =>
        cat.id === categoryId
          ? { ...cat, items: cat.items.filter(item => item.id !== itemId) }
          : cat
      )
    )
  }

  const handleToggleAvailability = (categoryId: string, itemId: string) => {
    setMenuCategories(categories =>
      categories.map(cat =>
        cat.id === categoryId
          ? {
              ...cat,
              items: cat.items.map(item =>
                item.id === itemId
                  ? { ...item, isAvailable: !item.isAvailable }
                  : item
              )
            }
          : cat
      )
    )
  }

  const handlePdfUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file && file.type === "application/pdf") {
      setMenuPdf(file)
    }
  }

  const handleSaveMenu = async () => {
    setLoading(true)
    try {
      // In a real implementation, you would upload the menu data to your API
      console.log("Saving menu:", { menuCategories, menuPdf })
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      alert("Menu saved successfully!")
    } catch (error) {
      console.error("Error saving menu:", error)
      alert("Failed to save menu")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white">Menu Management</h2>
        <Button
          onClick={handleSaveMenu}
          disabled={loading}
          className="bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700"
        >
          <Save className="h-4 w-4 mr-2" />
          {loading ? "Saving..." : "Save Menu"}
        </Button>
      </div>

      {/* PDF Menu Upload */}
      <Card className="bg-white/5 border-blue-500/20 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            <FileText className="h-5 w-5 text-blue-500" />
            PDF Menu Upload
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <Label className="text-gray-300">Upload Menu PDF</Label>
              <div className="mt-2">
                <input
                  ref={pdfInputRef}
                  type="file"
                  accept=".pdf"
                  onChange={handlePdfUpload}
                  className="hidden"
                />
                <Button
                  onClick={() => pdfInputRef.current?.click()}
                  variant="outline"
                  className="border-blue-500/50 text-blue-400 hover:bg-blue-500/10 bg-transparent"
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Choose PDF File
                </Button>
              </div>
              {menuPdf && (
                <div className="mt-2 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-blue-500" />
                  <span className="text-sm text-gray-300">{menuPdf.name}</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setMenuPdf(null)}
                    className="text-red-400 hover:text-red-300"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Digital Menu Builder */}
      <Card className="bg-white/5 border-blue-500/20 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            <ImageIcon className="h-5 w-5 text-blue-500" />
            Digital Menu Builder
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Add Category */}
          <div className="flex gap-2">
            <Input
              placeholder="New category name"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="bg-white/10 border-blue-500/50 text-white"
            />
            <Button
              onClick={handleAddCategory}
              className="bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Category
            </Button>
          </div>

          {/* Menu Categories */}
          {menuCategories.map((category) => (
            <div key={category.id} className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-white">{category.name}</h3>
                <Button
                  onClick={() => {
                    setNewItem({ ...newItem, category: category.id })
                    setShowAddItem(true)
                  }}
                  size="sm"
                  className="bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700"
                >
                  <Plus className="h-3 w-3 mr-1" />
                  Add Item
                </Button>
              </div>

              {/* Menu Items */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {category.items.map((item) => (
                  <Card key={item.id} className="bg-white/5 border-gray-700">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-semibold text-white">{item.name}</h4>
                        <div className="flex gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleToggleAvailability(category.id, item.id)}
                            className={`p-1 ${
                              item.isAvailable 
                                ? "text-green-400 hover:text-green-300" 
                                : "text-red-400 hover:text-red-300"
                            }`}
                          >
                            <Eye className="h-3 w-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleRemoveItem(category.id, item.id)}
                            className="text-red-400 hover:text-red-300 p-1"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                      <p className="text-sm text-gray-400 mb-2">{item.description}</p>
                      <div className="flex justify-between items-center">
                        <span className="text-lg font-bold text-green-400">₹{item.price}</span>
                        <Badge 
                          className={
                            item.isAvailable 
                              ? "bg-green-500/20 text-green-400 border-green-500/30"
                              : "bg-red-500/20 text-red-400 border-red-500/30"
                          }
                        >
                          {item.isAvailable ? "Available" : "Unavailable"}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}

          {/* Add Item Modal */}
          {showAddItem && (
            <Card className="bg-white/10 border-blue-500/30">
              <CardHeader>
                <CardTitle className="flex items-center justify-between text-white">
                  Add New Item
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setShowAddItem(false)}
                    className="text-gray-400 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-gray-300">Item Name</Label>
                    <Input
                      value={newItem.name}
                      onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                      className="bg-white/10 border-blue-500/50 text-white"
                    />
                  </div>
                  <div>
                    <Label className="text-gray-300">Price (₹)</Label>
                    <Input
                      type="number"
                      value={newItem.price}
                      onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
                      className="bg-white/10 border-blue-500/50 text-white"
                    />
                  </div>
                </div>
                <div>
                  <Label className="text-gray-300">Description</Label>
                  <Textarea
                    value={newItem.description}
                    onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                    className="bg-white/10 border-blue-500/50 text-white"
                    rows={2}
                  />
                </div>
                <div>
                  <Label className="text-gray-300">Image URL (Optional)</Label>
                  <Input
                    value={newItem.imageUrl}
                    onChange={(e) => setNewItem({ ...newItem, imageUrl: e.target.value })}
                    className="bg-white/10 border-blue-500/50 text-white"
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={() => setShowAddItem(false)}
                    variant="outline"
                    className="flex-1 border-gray-700 hover:bg-gray-800 bg-transparent"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleAddItem}
                    className="flex-1 bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700"
                  >
                    Add Item
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>
    </div>
  )
}