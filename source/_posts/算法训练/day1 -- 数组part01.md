---
title: 算法训练day1 -- 数组part01
date: 2026-07-09 22:00:00
tags: 
    - C#
    - 算法
categories: 
    - 日常算法训练记录
---

# day1 -- 数组part01

### 704.二分查找

- 力扣题目链接：[704. 二分查找 - 力扣（LeetCode）](https://leetcode.cn/problems/binary-search/description/)

- 文档讲解：[704. 二分查找 | 二分查找 | 有序数组 | 循环不变量 | 代码随想录](https://programmercarl.com/0704.%E4%BA%8C%E5%88%86%E6%9F%A5%E6%89%BE.html)
- 视频讲解：[手把手带你撕出正确的二分法 | 二分查找法 | 二分搜索法 | LeetCode：704. 二分查找_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1fA4y1o715/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)
- 状态：完成

---

思路：题目中“有序的升序数组”、“O(log n)时间复杂度”摆明使用二分法做此题。

第一种写法，范围左闭右开即 `[left ,right)`：

```csharp
//C#版
public class Solution {
    public int Search(int[] nums, int target) {
        //左闭右开
        int right = nums.Length;
        int left = 0;
        while(right > left){    
            int mid = (right + left) / 2;
            if (nums[mid] == target){
                return mid;
            }
            else if (nums[mid] < target){
                left = mid + 1;
            }
            else {
                right = mid;
            }
        }
        return -1;
    }
}
```

```cpp
//cpp版
class Solution {
public:
    int search(vector<int>& nums, int target) {
        int leftindex = 0;
        int rightindex = nums.size() - 1;
        //左闭右闭的区间
        while (rightindex >= leftindex){
            int mid = (rightindex + leftindex) / 2;
            if (nums[mid] == target){
                return mid;
            }
            if (nums[mid] < target){
                leftindex = mid + 1;
            }
            else {
                rightindex = mid - 1;
            }
        }
        return -1;
    }
};
```

第二种写法，范围左闭右闭即 `[left ,right]`：

```csharp
public class Solution {
    public int Search(int[] nums, int target) {
        //左闭右闭
        int right = nums.Length - 1;
        int left = 0;
        while(right >= left){    
            int mid = (right + left) / 2;
            if (nums[mid] == target){
                return mid;
            }
            else if (nums[mid] < target){
                left = mid + 1;
            }
            else {
                right = mid - 1;
            }
        }
        return -1;
    }
}
```

```cpp
class Solution {
public:
    int search(vector<int>& nums, int target) {
        int leftindex = 0;
        int rightindex = nums.size();
        //左闭右闭的区间
        while (rightindex > leftindex){
            int mid = (rightindex + leftindex) / 2;
            if (nums[mid] == target){
                return mid;
            }
            if (nums[mid] < target){
                leftindex = mid + 1;
            }
            else {
                rightindex = mid;
            }
        }
        return -1;
    }
};
```

注意right的赋值，循环终止条件的不同

### 27.移除元素

- 力扣题目链接：[27. 移除元素 - 力扣（LeetCode）](https://leetcode.cn/problems/remove-element/description/)

- 文档讲解：[27. 移除元素 | 双指针法 | 原地覆盖 | 代码随想录](https://programmercarl.com/0027.%E7%A7%BB%E9%99%A4%E5%85%83%E7%B4%A0.html)
- 视频讲解：[数组中移除元素并不容易！ | LeetCode：27. 移除元素_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV12A4y1Z7LP/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)
- 状态：完成

---

#### 暴力解法：

思路：看到“原地”、把值等于val的元素移到数组最后，设想了用冒泡排序改条件来实现

```csharp
public class Solution {
    public int RemoveElement(int[] nums, int val) {
        int l = nums.Length;
        int temp;
        for (int i = 0; i < l - 1; i++){  //要循环l - 1次
            for (int j = 0; j < l - i - 1; j++)
            //等价于这个数大（要后移）
            if (nums[j] == val){
                temp = nums[j];
                nums[j] = nums[j+1];
                nums[j+1] = temp;
            } 
        }
        int count = 0;
        while (count < l){
            if (nums[count] == val){
                return count;
            }
            count++;
        }
        return l;
    }
}
```

分析：时间复杂度O(n2),空间复杂度O(1)

#### 双指针（快慢指针）法：

思路：用快指针剔除值等于val的元素，在原数组上覆写

```csharp
//C#
public class Solution {
    public int RemoveElement(int[] nums, int val) {
        //双指针法
        int slowindex = 0;
        int fastindex = 0;
        int l = nums.Length;
        while (fastindex < l){
            if (nums[fastindex] != val){
                nums[slowindex++] = nums[fastindex];
            }
            fastindex++;
        }
        return slowindex;
    }
}
```

```cpp
//cpp
class Solution {
public:
    int removeElement(vector<int>& nums, int val) {
        int slowindex = 0;
        int fastindex = 0;
        int l = nums.size();
        while (fastindex < l){
            if(nums[fastindex] != val){
                nums[slowindex++] = nums[fastindex];
            }
            fastindex++;
        }
        return slowindex;
    }
};
```

分析：时间复杂度O(n),空间复杂度O(1)

（这一遍写的好顺=D）

### 977.有序数组的平方：

- 力扣题目链接：[977. 有序数组的平方 - 力扣（LeetCode）](https://leetcode.cn/problems/squares-of-a-sorted-array/description/)

- 文档讲解：[977.有序数组的平方 | 双指针 | 有序数组 | 平方排序 | 代码随想录](https://programmercarl.com/0977.%E6%9C%89%E5%BA%8F%E6%95%B0%E7%BB%84%E7%9A%84%E5%B9%B3%E6%96%B9.html)
- 视频讲解：[双指针法经典题目 | LeetCode：977.有序数组的平方_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1QB4y1D7ep/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)
- 状态：完成

---

思路：用双指针从两端向绝对值为0的中间逼近，按大小写到新的数组里

```csharp
public class Solution {
    public int[] SortedSquares(int[] nums) {
        int[] ans = new int[nums.Length];
        int rightindex = nums.Length - 1;
        int leftintdex = 0;
        int nowindex = nums.Length - 1;
        while (leftintdex <= rightindex){   //以绝对值大小为基准决定逼近
            if (Math.Abs(nums[leftintdex]) <= nums[rightindex]){
                ans[nowindex--] = (int)Math.Pow(nums[rightindex--], 2);

            }
            else if (Math.Abs(nums[leftintdex]) > nums[rightindex]){
                ans[nowindex--] = (int)Math.Pow(nums[leftintdex++], 2);
            }
        }
        return ans;
    }
}
```

```cpp
class Solution {
public:
    vector<int> sortedSquares(vector<int>& nums) {
        int leftindex = 0;
        int rightindex = nums.size() - 1;
        vector<int> ans(nums.size());
        int nowindex = nums.size() - 1;
        while (nowindex >= 0){
            if(abs(nums[leftindex]) < nums[rightindex]){
                ans[nowindex--] = pow(nums[rightindex--], 2);
            }
            else{
                ans[nowindex--] = pow(nums[leftindex++], 2);
            }
        }
        return ans;
    }
}; 
```

分析：时间复杂度O(n)，空间复杂度O(n)

---

‍
