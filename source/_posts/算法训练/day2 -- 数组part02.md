---
title: 算法训练day2 -- 数组part02
date: 2026-07-09 22:00:00
tags: 
    - C#
    - 算法
categories: 
    - 日常算法训练记录
---

# day2 -- 数组part02

### 209.长度最小的子数组

- 力扣题目链接：[209. 长度最小的子数组 - 力扣（LeetCode）](https://leetcode.cn/problems/minimum-size-subarray-sum/description/)
- 文档讲解：[209.长度最小的子数组 | 滑动窗口 | 连续子数组 | 代码随想录](https://programmercarl.com/0209.%E9%95%BF%E5%BA%A6%E6%9C%80%E5%B0%8F%E7%9A%84%E5%AD%90%E6%95%B0%E7%BB%84.html)
- 视频讲解：[拿下滑动窗口！ | LeetCode 209 长度最小的子数组_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1tZ4y1q7XE/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)
- 状态：完成

---

思路：使用滑动窗口可以做到一次遍历就能找到符合条件的子数组

```csharp
public class Solution {
    public int MinSubArrayLen(int target, int[] nums) {
        int rightindex = 0;
        int leftindex = 0;   //这里取用左闭右闭
        int l = nums.Length;
        int nowsum = nums[0];
        int ans = int.MaxValue;
        while (true){
            if (nowsum >= target){
                ans = (rightindex - leftindex + 1 < ans) ? (rightindex - leftindex + 1) : ans;
                nowsum -= nums[leftindex];
                leftindex++;
            }
            else{
                rightindex++;
                if (rightindex >= nums.Length) break;
                nowsum += nums[rightindex];
            }
        }
        return ans < 10e5 ? ans : 0;
    }
}
```

通过控制前后指针的移动来找到符合条件的范围，并记录长度最小值

### 59.螺旋矩阵 **II**

- 力扣题目链接：[59. 螺旋矩阵 II - 力扣（LeetCode）](https://leetcode.cn/problems/spiral-matrix-ii/description/)
- 文档讲解：[59.螺旋矩阵II | 螺旋矩阵 | 模拟 | 循环不变量 | 代码随想录](https://programmercarl.com/0059.%E8%9E%BA%E6%97%8B%E7%9F%A9%E9%98%B5II.html)
- 视频讲解：[一入循环深似海 | LeetCode：59.螺旋矩阵II_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1SL4y1N7mV/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)

- 状态：完成

---

思路：用边界检测的方法限制元素生成位置

```csharp
public class Solution {
    public int[][] GenerateMatrix(int n) {
        int[][] ans = new int[n][];
        // 初始化交错数组
        for (int i = 0; i < n; i++) ans[i] = new int[n];

        int x = 0, y = 0, state = 0;  //state:0-右，1-下，2-左，3-上

        // 方向向量：右(0,1), 下(1,0), 左(0,-1), 上(-1,0)
        int[] dx = { 0, 1, 0, -1 };
        int[] dy = { 1, 0, -1, 0 };

        for (int i = 1; i <= n * n; i++) {
            ans[x][y] = i;

            // 计算下一位置
            int nx = x + dx[state];
            int ny = y + dy[state];
            // 检查下一位置是否越界 或 已填充
            if (nx < 0 || nx >= n || ny < 0 || ny >= n || ans[nx][ny] != 0) {
                state = (state + 1) % 4; // 撞墙换向
                nx = x + dx[state];
                ny = y + dy[state];
            }

            x = nx;
            y = ny;
        }
        return ans;
    }
}
```

遇到的问题：

1. Leetcode要求返回的是交错数组`int[][]`​而非二维矩阵数组`int [,]`，需要初始化；

2. 怎样能把转向逻辑写在一个 if 语句中避免大量 if-else

看了文档讲解的启发：

找循环不变量，上面这种题解我认为是遵循了条件的循环不变量，即利用方向向量做到每一次需要判断的条件是一样的，

只需要关心向下一步填充元素直到需要转向。

### 区间和

（本题为代码随想录扩充题目）

- 题目链接：[58. 区间和（第九期模拟笔试）](https://kamacoder.com/problempage.php?pid=1070)
- 文档讲解：[58. 区间和 | 前缀和 | 区间查询 | 代码随想录](https://www.programmercarl.com/kamacoder/0058.%E5%8C%BA%E9%97%B4%E5%92%8C.html)
- 状态：完成

---

- 前缀和是什么：[前缀和与差分 图文并茂 超详细整理（全网最通俗易懂）-CSDN博客](https://blog.csdn.net/weixin_45629285/article/details/111146240?ops_request_misc=elastic_search_misc&request_id=8c96c5a9ab420e118170e089205b426a&biz_id=0&utm_medium=distribute.pc_search_result.none-task-blog-2~all~top_positive~default-1-111146240-null-null.142^v102^pc_search_result_base9&utm_term=%E5%89%8D%E7%BC%80%E5%92%8C%E5%B7%AE%E5%88%86%E7%AE%97%E6%B3%95&spm=1018.2226.3001.4187)

用C#实现一个类方法（不从控制台输入了）：

```csharp
public class Solution_58
{
    public int qianzhuihe(int n, int[] nums, int a, int b)
    {
        //前缀和数组
        int[] pre = new int[n + 1];
        pre[0] = 0;

        int l = nums.Length;
        for (int i = 0; i < l; i++)
        {
            pre[i + 1] = nums[i] + pre[i];
        }
        
        return pre[b + 1] - pre[a];
    }
}
```

一些测试样例，均通过：

```csharp
public class Program
{
    public static void Main(String[] args)
    {
        Solution_58 solution = new Solution_58();
        
        // 测试案例1: nums = [1,2,3,4], a=1, b=3, 期望结果: 9 (2+3+4)
        int[] nums1 = {1, 2, 3, 4};
        int result1 = solution.qianzhuihe(nums1.Length, nums1, 1, 3);
        Console.WriteLine($"测试1: 区间和 [1,3] = {result1} (期望: 9)");
        
        // 测试案例2: nums = [1,2,3,4], a=0, b=0, 期望结果: 1
        int result2 = solution.qianzhuihe(nums1.Length, nums1, 0, 0);
        Console.WriteLine($"测试2: 区间和 [0,0] = {result2} (期望: 1)");
        
        // 测试案例3: nums = [1,2,3,4], a=0, b=3, 期望结果: 10 (1+2+3+4)
        int result3 = solution.qianzhuihe(nums1.Length, nums1, 0, 3);
        Console.WriteLine($"测试3: 区间和 [0,3] = {result3} (期望: 10)");
        
        // 测试案例4: nums = [5], a=0, b=0, 期望结果: 5
        int[] nums2 = {5};
        int result4 = solution.qianzhuihe(nums2.Length, nums2, 0, 0);
        Console.WriteLine($"测试4: 区间和 [0,0] = {result4} (期望: 5)");
    }
}
```

### 开发商购买土地

（本题为代码随想录扩充题目）

- 题目链接：[44. 开发商购买土地（第五期模拟笔试）](https://kamacoder.com/problempage.php?pid=1044)

- 文档讲解：[44. 开发商购买土地 | 前缀和 | 矩阵划分 | 代码随想录](https://www.programmercarl.com/kamacoder/0044.%E5%BC%80%E5%8F%91%E5%95%86%E8%B4%AD%E4%B9%B0%E5%9C%9F%E5%9C%B0.html#%E6%80%9D%E8%B7%AF)
- 状态：完成

---

```csharp
public class Solution_49
{
    //n行数  m列数  price[i][j]表示第i行第j列的土地价格
    public int Solution(int n, int m, int[,] price)
    {
        //因为只能纵向和横向分,所以在纵向和横向各做一次前缀和
        //纵向前缀和
        int[] precolumn = new int[m + 1];
        precolumn[0] = 0;
        for (int i = 0; i < m; i++)
        {
            for (int j = 0; j < n; j++)
            {
                precolumn[i + 1] += price[j, i];
            }
        }
        //横向前缀和
        int[] prerow = new int[n + 1];
        prerow[0] = 0;
        for (int i = 0; i < n; i++)
        {
            for (int j = 0; j < m; j++)
            {
                prerow[i + 1] += price[i, j];
            }
        }
        
        int ans = int.MaxValue;
        //纵向分割
        for (int i = 1; i <= m; i++)
        {
            int nowmin = precolumn[i] - precolumn[i - 1];
            if (nowmin < ans) ans = nowmin;
        }
        //横向分割
        for (int i = 1; i <= n; i++)
        {
            int nowmin = prerow[i] - prerow[i - 1];
            if (nowmin < ans) ans = nowmin;
        }

        return ans;
    }
}
```

测试通过

```csharp
public class Program
{
    public static void Main(string[] args)
    {
        Solution_49 s = new Solution_49();
        int n = 3;
        int m = 3;
        int[,] price = {{1,2,3}, {2,1,3}, {1,2,3}};
        Console.WriteLine(s.Solution(n, m, price));
    }
}
```

‍

### 数组篇总结：[数组总结篇 | 二分法 | 双指针法 | 滑动窗口 | 代码随想录](https://programmercarl.com/%E6%95%B0%E7%BB%84%E6%80%BB%E7%BB%93%E7%AF%87.html#%E6%95%B0%E7%BB%84%E7%90%86%E8%AE%BA%E5%9F%BA%E7%A1%80)

‍
