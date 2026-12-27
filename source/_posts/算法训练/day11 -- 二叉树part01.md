---
title: 算法训练day11 -- 二叉树part01
date: 2026-07-09 22:00:00
tags: 
    - C#
    - 算法
categories: 
    - 日常算法训练记录
---

# day11 -- 二叉树part01

#### 理论基础：[二叉树理论基础篇 | 二叉树 | 遍历 | 存储方式 | 代码随想录-全网最全算法数据结构刷题学习路线|图文+视频教程|免费开源](https://programmercarl.com/%E4%BA%8C%E5%8F%89%E6%A0%91%E7%90%86%E8%AE%BA%E5%9F%BA%E7%A1%80.html#%E4%BA%8C%E5%8F%89%E6%A0%91%E7%9A%84%E5%AD%98%E5%82%A8%E6%96%B9%E5%BC%8F)

---

注意二叉树节点的定义：

```csharp
/**
 * Definition for a binary tree node.
 * public class TreeNode {
 *     public int val;
 *     public TreeNode left;
 *     public TreeNode right;
 *     public TreeNode(int val=0, TreeNode left=null, TreeNode right=null) {
 *         this.val = val;
 *         this.left = left;
 *         this.right = right;
 *     }
 * }
 */
```

### 二叉树的前中后序遍历（广度优先遍历）（递归版）

前中后序遍历是什么：

前序：根 -- 左 -- 右

中序：左 -- 根 -- 右

后序：左 -- 右 -- 根

- 力扣题目链接：

  [144. 二叉树的前序遍历 - 力扣（LeetCode）](https://leetcode.cn/problems/binary-tree-preorder-traversal/description/)

  [94. 二叉树的中序遍历 - 力扣（LeetCode）](https://leetcode.cn/problems/binary-tree-inorder-traversal/description/)

  [145. 二叉树的后序遍历 - 力扣（LeetCode）](https://leetcode.cn/problems/binary-tree-postorder-traversal/)
- 文章讲解：[二叉树的递归遍历 | 递归 | 二叉树遍历 | 代码随想录-全网最全算法数据结构刷题学习路线|图文+视频教程|免费开源](https://programmercarl.com/%E4%BA%8C%E5%8F%89%E6%A0%91%E7%9A%84%E9%80%92%E5%BD%92%E9%81%8D%E5%8E%86.html#%E7%AE%97%E6%B3%95%E5%85%AC%E5%BC%80%E8%AF%BE)
- 视频讲解：[每次写递归都要靠直觉？ 这次带你学透二叉树的递归遍历！| LeetCode：144.前序遍历，145.后序遍历，94.中序遍历_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1Wh411S7xt/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)

---

#### 前序遍历

```csharp
public class Solution {
    public IList<int> PreorderTraversal(TreeNode root) {
        List<int> ans = new();
        if (root == null) return ans;
        Traversal(root, ans);
        return ans;
    }
    public void Traversal(TreeNode cur, IList<int> ans){
        if (cur == null) return;
        ans.Add(cur.val);
        Traversal(cur.left, ans);
        Traversal(cur.right, ans);
    }
}
```

#### 中序遍历

```csharp
public class Solution {
    public IList<int> InorderTraversal(TreeNode root) {
        List<int> ans = new();
        if (root == null) return ans;
        Tranversal(root, ans);
        return ans;
    }
    public void Tranversal(TreeNode cur, IList<int> ans){
        if (cur == null) return;
        Tranversal(cur.left, ans);
        ans.Add(cur.val);
        Tranversal(cur.right, ans);
    }
}
```

#### 后序遍历

```csharp
public class Solution {
    public IList<int> PostorderTraversal(TreeNode root) {
        List<int> ans = new();
        if (root == null) return ans;
        Traversal(root, ans);
        return ans;
    }
    public void Traversal(TreeNode cur, IList<int> ans){
        if (cur == null) return;
        Traversal(cur.left, ans);
        Traversal(cur.right, ans);
        ans.Add(cur.val);
    }
}
```

‍

### 二叉树的前中后序遍历（迭代版）（利用栈）

#### 前序

```csharp
/**
 * Definition for a binary tree node.
 * public class TreeNode {
 *     public int val;
 *     public TreeNode left;
 *     public TreeNode right;
 *     public TreeNode(int val=0, TreeNode left=null, TreeNode right=null) {
 *         this.val = val;
 *         this.left = left;
 *         this.right = right;
 *     }
 * }
 */
public class Solution {
    public IList<int> PreorderTraversal(TreeNode root) {
        List<int> ans = new List<int>();
        Stack<TreeNode> st = new Stack<TreeNode>();
        if (root == null) return ans;
        st.Push(root);
        while (st.Count != 0){
            TreeNode node = st.Pop();
            ans.Add(node.val);
            if (node.right != null) st.Push(node.right);
            if (node.left != null) st.Push(node.left);
        }
        return ans;
    }
}
```

#### 中序

```csharp
public class Solution {
    public IList<int> InorderTraversal(TreeNode root) {
        List<int> ans = new();
        Stack<TreeNode> temp = new();
        TreeNode t = root;
        while (t != null || temp.Count != 0){
            if (t != null){
                temp.Push(t);
                t = t.left;
            }
            else{
                t = temp.Pop();
                ans.Add(t.val);
                t = t.right;
            }
        }   
        return ans;
    }
}
```

#### 后序

![image](/assets/算法训练/image-20260707143855-340jxij.png)

```csharp
public class Solution {
    public IList<int> PostorderTraversal(TreeNode root) {
        List<int> rans = new();
        Stack<TreeNode> tmp = new();
        if (root == null) return rans;
        tmp.Push(root);
        TreeNode t;
        while (tmp.Count != 0){
            t = tmp.Pop();
            rans.Add(t.val);
            if (t.left != null) tmp.Push(t.left);
            if (t.right != null) tmp.Push(t.right);
        }
        rans.Reverse();
        return rans;
    }
```

### 二叉树的前中后序遍历（统一迭代版）

略

[二叉树的统一迭代法 | 统一迭代法 | 栈 | 二叉树遍历 | 代码随想录-全网最全算法数据结构刷题学习路线|图文+视频教程|免费开源](https://programmercarl.com/%E4%BA%8C%E5%8F%89%E6%A0%91%E7%9A%84%E7%BB%9F%E4%B8%80%E8%BF%AD%E4%BB%A3%E6%B3%95.html#%E6%80%9D%E8%B7%AF)

### 层序遍历（深度优先遍历）（利用队列实现）

```cpp
/**
 * Definition for a binary tree node.
 * public class TreeNode {
 *     public int val;
 *     public TreeNode left;
 *     public TreeNode right;
 *     public TreeNode(int val=0, TreeNode left=null, TreeNode right=null) {
 *         this.val = val;
 *         this.left = left;
 *         this.right = right;
 *     }
 * }
 */
public class Solution {
    public IList<IList<int>> LevelOrder(TreeNode root) {
        List<IList<int>> ans = new();
        if (root == null) return ans;
        Queue<TreeNode> tmp = new();
        tmp.Enqueue(root);
        int size = 1;
        ans.Add(new List<int>{root.val});
        while (tmp.Count != 0){
            int i = size;
            size = 0;
            for (; i > 0; i--){

                TreeNode t = tmp.Dequeue();
                if (t.left != null){
                    tmp.Enqueue(t.left);
                    size++;
                } 
                if (t.right != null){
                    tmp.Enqueue(t.right);
                    size++;
                }
            }
            if (size != 0){
                List<int> a = new();
                foreach (var b in tmp.ToList()){
                    a.Add(b.val);
                }
                ans.Add(a);
            }
        }
        return ans;
    }
}
```

![image](/assets/算法训练/image-20260707152203-j1mkic6.png)
