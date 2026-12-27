---
title: 算法训练day12 -- 二叉树part02
date: 2026-07-09 22:00:00
tags: 
    - C#
    - 算法
categories: 
    - 日常算法训练记录
---

# day12 -- 二叉树part02

### 226.翻转二叉树

- 力扣题目链接：[226. 翻转二叉树 - 力扣（LeetCode）](https://leetcode.cn/problems/invert-binary-tree/)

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
    public TreeNode InvertTree(TreeNode root) {
        Queue<TreeNode> q = new();
        if (root == null) return root;
        q.Enqueue(root);
        while(q.Count != 0){
            TreeNode t = q.Dequeue();
            if (t.left != null || t.right != null){
                TreeNode tmp = t.left;
                t.left = t.right;
                t.right = tmp;
                if (t.left != null) q.Enqueue(t.left);
                if (t.right != null) q.Enqueue(t.right);
            }
        }
        return root;
    }
}
```

写题的时候参考了前一天广搜算法的队列用法（不过这里用栈也一样的没有先后顺序）

### 101.对称二叉树

- 力扣题目链接：[101. 对称二叉树 - 力扣（LeetCode）](https://leetcode.cn/problems/symmetric-tree/description/)

其实等价于判断根节点下的左右子树是否对称

#### 递归写法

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
    public bool IsSymmetric(TreeNode root) {
        if (root == null) return true;
        return Comp(root.left, root.right);
    }

    bool Comp(TreeNode left, TreeNode right){  //单层递归：两比较节点值相等且子节点都相等
        if (left != null && right == null || left == null && right != null) return false;
        else if (left == null && right == null) return true;
        else if (left.val != right.val) return false;
        //此时两边都不为空且数值相等
        bool outside = Comp(left.left, right.right);
        bool inside = Comp(left.right, right.left);
        return outside && inside;
    }
}
```

#### 迭代写法（依旧利用队列）

```csharp
public class Solution {
    public bool IsSymmetric(TreeNode root) {
        Queue<TreeNode> q = new();
        if (root == null) return true;
        q.Enqueue(root.left);
        q.Enqueue(root.right);
        while(q.Count != 0){
            //成对拿出比较
            TreeNode t1 = q.Dequeue();
            TreeNode t2 = q.Dequeue();
            if (t1 == null && t2 == null) continue;
            if (t1 == null || t2 == null || t1.val != t2.val) return false;

            //成对存入方便成对取出比较
            q.Enqueue(t1.left);
            q.Enqueue(t2.right);
            q.Enqueue(t1.right);
            q.Enqueue(t2.left);
        }
        return true;
    }
}
```

### 104.二叉树的最大深度

- 力扣题目链接：[104. 二叉树的最大深度 - 力扣（LeetCode）](https://leetcode.cn/problems/maximum-depth-of-binary-tree/description/)

#### 递归算法

1

```csharp
public class Solution {

    public int depth = 1;

    public int MaxDepth(TreeNode root) {
        if (root == null) return 0;
        CalDepth(1, root);
        return depth;
    }

    private void CalDepth(int nowDep, TreeNode t){
        if (nowDep >= depth) depth = nowDep;
 
        if (t.left != null) CalDepth(nowDep + 1, t.left);
        if (t.right != null) CalDepth(nowDep + 1, t.right); //这里维护的这个nowDep做到了每下一层加1的效果
    }
}//我的同桌写法
```

2

```csharp
public class Solution {
    public int MaxDepth(TreeNode root) {
        return CalDepth(root);
    }

    public int CalDepth(TreeNode root) { //单层递归：比较左节点和右节点深度大小，较大者+1为此节点的深度
        if(root == null) return 0;

        int leftDepth = CalDepth(root.left);
        int rightDepth = CalDepth(root.right);

        return 1 + Math.Max(leftDepth, rightDepth);
    }
}
```

### 111.二叉树的最小深度

- 力扣题链：[111. 二叉树的最小深度 - 力扣（LeetCode）](https://leetcode.cn/problems/minimum-depth-of-binary-tree/description/)

```csharp
public class Solution {

    public int depth = 100000;

    public int MinDepth(TreeNode root) {
        if (root == null) return 0;
        CalDepth(1, root);
        return depth;
    }

    private void CalDepth(int nowDep, TreeNode t){
        if (nowDep <= depth && t.left == null && t.right == null) depth = nowDep;
 
        if (t.left != null) CalDepth(nowDep + 1, t.left);
        if (t.right != null) CalDepth(nowDep + 1, t.right); //这里维护的这个nowDep做到了每下一层加1的效果
    }
}
//同桌写法小改即可，无敌了
```
